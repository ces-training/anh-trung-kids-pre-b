/* Pre B · web nhà · vỏ giao diện chép khung của Little Seed / Seedling, dùng chung cho cả 15 tuần.
   Chỉ dựng cái vỏ: màn chào Cô Hươu, thanh vàng bên trái (điện thoại: thanh dưới), trang chủ, bản đồ, trang ngày (các ô "Bước"),
   Hộp ôn, Đổi quà, Thư viện, Ba mẹ, thanh "Xem thêm", cột Vinh danh, màn chọn tuần. Cách chơi bên trong từng bước do
   pb-day.js / pbg-day.js / pbg-games.js lo (PB.runDayG, PB.start). Không dùng #/đường dẫn: chuyển màn bằng ngăn xếp trong trang.
   Nút chưa làm (Huy hiệu, Báo cáo, Đổi quà thật) giữ đủ vị trí, hiện mờ "Sắp có".
   Giữ chỗ nối cho các bài kiểm: PB.hubDay(ngày[, bước]), PB.hubPlay(game, ngày), PB.hubWeek(id), #pb-host, host.dataset.step. */
(function () {
  'use strict';
  var PB = window.PB, el = PB.el, esc = PB.esc, R = window.PB_ROOT || '';

  var WEEKS = PB.WEEKS;
  function wk(id) { return WEEKS.filter(function (w) { return w.id === id; })[0]; }
  function wkIdx(id) { for (var i = 0; i < WEEKS.length; i++) if (WEEKS[i].id === id) return i; return 0; }
  function realUrl() { return R + 'real/pre-b-u11-preview.html?v=2512'; }

  function U() { return PB.unit; }
  function uid() { return PB.unit ? PB.unit.unit : 'O'; }
  function key(n) { return 'pb_' + n + '_' + uid(); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }

  var S = { done: {}, buoc: {}, weak: [], xt: { d: '', ids: [], total: 0 }, stack: [], cur: null, scr: null, root: null, lib: { kind: 'all', scope: 'this' } };
  var SCREENS = {};
  var COL = { thetu: '#E3262E', reader: '#7B5CD6', bb: '#2F6FD6', truyen: '#F28C00', hoidap: '#1FA5A0', am: '#3BB273', oxv: '#8A5CD6', game: '#E3262E', yt: '#D6428B', magic: '#7B5CD6', market: '#F28C00', interview: '#1FA5A0', show: '#E3262E', greet: '#3BB273', hi: '#3BB273', bye: '#8A94A0' };
  var EMO = { thetu: '🃏', reader: '📗', bb: '📖', truyen: '🎞️', hoidap: '💬', am: '🔤', oxv: '🔁', game: '🎮', yt: '🎵', magic: '✨', market: '🛒', interview: '🎤', show: '🌟', greet: '👋', hi: '👋', bye: '👋' };
  var BBK = { listen_touch: 'Nghe và chạm', predict: 'Đoán trang sau', say: 'Nói theo', cloze: 'Điền từ', listen_all: 'Nghe cả sách', tell: 'Kể lại' };

  function days() { return Object.keys(U().days).filter(function (n) { return +n < 900; }).map(Number).sort(function (a, b) { return a - b; }); }
  function isDone(n) { return !!S.done[n]; }
  /* từng bước đã học: chỉ khi ĐỦ mọi bước thì ngày mới tính là xong (tester 25/12: học mỗi bước cuối mà cả ngày thành xong) */
  function buocXong(n, i) { return isDone(n) || !!(S.buoc[n] || {})[i]; }
  function ghiBuoc(n, i) { if (n >= 900) return; (S.buoc[n] = S.buoc[n] || {})[i] = 1; lsSet(key('buoc'), S.buoc); }
  function buocThieu(n) { var a = [], t = ((U().days[n] || {}).steps || []).length; for (var i = 1; i <= t; i++) if (!buocXong(n, i)) a.push(i); return a; }
  /* sao đã kiếm = mỗi ngày xong 1 sao (cả 15 tuần) + sao xem thêm. Phòng đổi quà dùng đúng số này làm "đã kiếm", không bị trừ khi đổi. */
  function dayCount() { var n = 0; WEEKS.forEach(function (w) { n += Object.keys(w.id === uid() ? S.done : lsGet('pb_done_' + w.id, {})).length; }); return n; }
  function starCount() { return dayCount() + (S.xt.total || 0); }
  function nextDay() { var d = days().filter(function (n) { return !isDone(n); })[0]; return d || days()[0]; }
  function refreshStars() { var n = starCount(); [].forEach.call(document.querySelectorAll('[data-pbs-stars]'), function (b) { b.textContent = n; }); }
  function stepName(s) { return s.t === 'game' && U().games[s.game] ? U().games[s.game].name : (s.t === 'hi' ? 'Chào' : s.t === 'bye' ? 'Tạm biệt' : PB.stepName(s)); }
  function stepSmall(s) {
    if (s.t === 'bb') return BBK[s.bk] || '';
    if (s.t === 'game' && U().games[s.game]) return U().games[s.game].chips.map(function (c) { return c[1]; }).join(' · ');
    if (s.t === 'reader') return 'Tuần trước';
    if (s.t === 'yt' && s.video) return s.video.kind === 'song' ? 'Bài hát' : (s.video.kind === 'story' ? 'Truyện video' : 'Hội thoại');
    return '';
  }

  /* ---- ghi nhớ: ngày đã xong, từ máy chưa nghe thấy (chỉ trong trình duyệt của bé) ---- */
  function load() { S.done = lsGet(key('done'), {}); S.buoc = lsGet(key('buoc'), {}); S.weak = lsGet(key('weak'), []); S.xt = lsGet('pb_xt', { d: '', ids: [], total: 0 }); var r = lsGet('pb_rate', 0); if (r) PB.rate = r; }
  var oldSave = PB.saveProgress;
  PB.saveProgress = function (info) {
    try {
      if (info && info.game === 'day' && info.day && info.day < 900 && !buocThieu(info.day).length) {
        S.done[info.day] = true; lsSet(key('done'), S.done);
        (PB.dayWeak || []).forEach(function (w) { if (S.weak.indexOf(w) < 0) S.weak.push(w); });
        lsSet(key('weak'), S.weak.slice(-30)); refreshStars();
      }
    } catch (e) { /* bỏ qua */ }
    return oldSave ? oldSave.apply(this, arguments) : undefined;
  };
  function weekDoneCount(id) { var d = lsGet('pb_done_' + id, {}); return Object.keys(d).length; }

  /* ---- ô to (khung .ht của Little Seed): viền màu, hình trên, dải tên dưới ---- */
  function tile(o) {
    var b = el('button', 'ht' + (o.cls ? ' ' + o.cls : '') + (o.state ? ' ' + o.state : ''));
    b.type = 'button'; b.style.setProperty('--tc', o.tc || '#E3262E');
    if (o.aria) b.setAttribute('aria-label', o.aria);
    if (o.soon) b.setAttribute('aria-disabled', 'true');
    b.appendChild(o.pic || el('div', 'ht-img'));
    b.appendChild(el('div', 'ht-lb', esc(o.label) + (o.small ? '<small>' + esc(o.small) + '</small>' : '')));
    if (o.badge) b.appendChild(el('span', 'ht-badge', o.badge));
    if (o.onclick && !o.soon) b.onclick = o.onclick;
    return b;
  }
  function picImg(path) {
    var box = el('div', 'ht-img'), i = el('img'); i.alt = ''; i.loading = 'lazy'; i.src = PB.mediaUrl(path); box.appendChild(i); return box;
  }
  function picEmo(emo, extra) { var box = el('div', 'ht-img'); box.appendChild(el('span', 'ht-emo' + (extra ? ' ' + extra : ''), emo)); return box; }
  function coverPath(u) {
    var b = u.bigbook && u.bigbook.pages && u.bigbook.pages[0]; if (b && b.img) return b.img;
    var r = u.reader && u.reader.frames && u.reader.frames[0]; if (r && r.img) return r.img;
    var w = (u.words || []).filter(function (x) { return x.act; })[0]; return w ? w.act : null;
  }
  /* Tranh minh hoạ của khung (kho tranh CES). Tuần có hình thật dùng hình của tuần; tuần còn hình máy tạm KHÔNG đưa hình máy vào ô,
     dùng tranh minh hoạ theo loại bước để ô luôn đẹp và đầy hình. */
  var UI = R + 'assets/ui/';
  function picArt(name, o) {
    o = o || {};
    var box = el('div', 'ht-img art' + (o.fit === 'contain' ? ' contain' : '')); if (o.bg) box.style.background = o.bg;
    var i = el('img'); i.alt = ''; i.loading = 'lazy'; i.src = UI + name + '.webp'; if (o.pos) i.style.objectPosition = o.pos;
    box.appendChild(i); return box;
  }
  function picScene() {
    var box = el('div', 'ht-img scene');
    box.innerHTML = '<img class="bg" alt="" src="' + UI + 'ls_park.webp"><img class="mascot" alt="" src="' + R + 'assets/huou.webp">';
    return box;
  }
  var STEP_ART = { thetu: 'cx_o_cards', reader: 'cx_o_story', bb: 'ls_o_truyen_v3', truyen: 'ls_o_truyen_v1', hoidap: 'cx_o_quiz', am: 'cx_o_words', oxv: 'cx_o_sort', yt: 'cx_o_speak',
    magic: 'ls_o_nhin_chu', market: 'ls_o_anh_trung', interview: 'ls_o_noi_theo', show: 'ls_man_khen', greet: 'ls_o_truyen_v1', hi: 'ls_o_truyen_v1', bye: 'ls_o_xem' };
  var GAME_ART = { g1: 'ls_o_cham_hinh', g2: 'cx_o_match', g3: 'ls_o_noi_theo', g5: 'cx_o_sort', g6: 'ls_o_do_con' };
  function realArt() { var w = wk(uid()); return !!(w && w.art); }
  function picCover(u) { var p = realArt() && coverPath(u || U()); return p ? picImg(p) : picScene(); }
  function firstAct() { var w = (U().words || []).filter(function (x) { return x.act; })[0]; return w ? w.act : null; }
  function tilePic(s) {
    var u = U(), p;
    if (realArt()) {
      if (s.t === 'reader') { p = s.frames && s.frames[0] && s.frames[0].img; if (p) return picImg(p); }
      if (s.t === 'bb') { p = (s.pages && s.pages[0] && s.pages[0].img) || (u.bigbook && u.bigbook.pages && u.bigbook.pages[0] && u.bigbook.pages[0].img); if (p) return picImg(p); }
    }
    if (s.t === 'game') return picArt(GAME_ART[s.game] || 'cx_o_match');
    if (s.t === 'yt') return picArt(s.video && s.video.kind && s.video.kind !== 'song' ? 'cx_o_video' : 'cx_o_speak');
    return picArt(STEP_ART[s.t] || 'cx_o_cards');
  }

  /* ---- chuyển màn bằng ngăn xếp ---- */
  function go(name, arg, o) {
    o = o || {};
    if (S.cur && !o.replace && !(S.cur.name === name && S.cur.arg === arg)) S.stack.push(S.cur);
    if (S.stack.length > 30) S.stack.shift();
    S.cur = { name: name, arg: arg }; render();
  }
  function back() {
    var p = S.stack.pop() || { name: 'home' };
    S.cur = p; render();
  }
  function render() {
    PB.newRun();
    if (window.PBQ && PBQ.leave) PBQ.leave();
    var scr = S.scr; scr.innerHTML = ''; scr.className = 'screen';
    var lesson = S.cur.name === 'play' || S.cur.name === 'playgame';
    document.body.classList.toggle('pbs-lesson', lesson);
    (SCREENS[S.cur.name] || SCREENS.home)(scr, S.cur.arg);
    markSide(); refreshStars();
    try { window.scrollTo(0, 0); } catch (e) { /* bỏ qua */ }
  }
  var SIDE_OF = { home: 'home', weeks: 'home', map: 'map', day: 'map', play: 'map', box: 'box', shop: 'shop', lib: 'lib', viewer: 'lib', games: 'lib', playgame: 'lib', parent: 'parent' };
  function markSide() {
    var on = SIDE_OF[S.cur.name];
    [].forEach.call(S.root.querySelectorAll('.sd-btn[data-go]'), function (b) { b.classList.toggle('on', b.dataset.go === on); });
  }

  /* ---- đầu màn: biểu tượng + tên, góc phải số sao ---- */
  function head(scr, emo, title, tc, sub) {
    var h = el('div', 'scr-head'); h.style.setProperty('--tc', tc || '#2F6FD6');
    h.innerHTML = '<span class="sh-emo" aria-hidden="true">' + emo + '</span><h2>' + esc(title) + '</h2>' + (sub ? '<small>' + esc(sub) + '</small>' : '') +
      '<span class="sh-star">⭐ <b data-pbs-stars>0</b></span>';
    scr.appendChild(h); return h;
  }
  function pill(text) { return el('span', 'ls-kick', esc(text)); }

  /* ================= Màn chào ================= */
  function splash() {
    var sp = el('div', 'splash'); sp.id = 'pbs-splash';
    sp.innerHTML = '<div class="sp-card"><div class="sp-pic" aria-hidden="true"><img src="' + R + 'assets/huou.webp" alt=""></div>' +
      '<button class="sp-go" type="button">Chạm để bắt đầu</button>' +
      '<p class="sp-cap">Bật loa để nghe Cô Hươu hướng dẫn nhé 🔊</p></div>';
    sp.querySelector('.sp-go').onclick = function () {
      try { PB.sfx.ok(); } catch (e) { /* bỏ qua */ }
      try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (e) { /* mở khoá tiếng */ }
      killSplash();
    };
    S.root.appendChild(sp);
    var b = sp.querySelector('.sp-go'); if (b && b.focus) b.focus();
  }
  function killSplash() { var sp = document.getElementById('pbs-splash'); if (sp) sp.remove(); }

  /* ================= Trang chủ ================= */
  function miniMap() {
    var box = el('div', 'ht-img');
    box.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="#BFE6F7"/><path d="M0 60 C30 48 60 66 90 56 S140 40 160 46 L160 90 L0 90Z" fill="#7CC651"/>' +
      '<path d="M-5 74 C25 58 50 82 80 66 S120 52 165 38" fill="none" stroke="#B8841F" stroke-width="9" stroke-linecap="round"/><path d="M-5 74 C25 58 50 82 80 66 S120 52 165 38" fill="none" stroke="#F6D58A" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="34" cy="62" r="6" fill="#FFC72C"/><circle cx="66" cy="68" r="6" fill="#3BB273"/><circle cx="100" cy="58" r="6" fill="#2F6FD6"/><circle cx="132" cy="46" r="6" fill="#7B5CD6"/></svg>';
    return box;
  }
  function vinhDanh() {
    var d = el('aside', 'vd');
    d.innerHTML = '<h3>🏆 Góc vinh danh</h3><p>Cô sẽ đăng video các bạn làm bài tốt ở đây mỗi tuần. Bé nào cũng có cơ hội lên hình.</p>' +
      '<div class="vd-slot"><span>🌟</span></div><div class="vd-slot"><span>🌟</span></div><div class="vd-slot"><span>🌟</span></div>';
    return d;
  }
  SCREENS.home = function (scr) {
    var u = U(), w = wk(uid()), nd = nextDay();
    scr.classList.add('screen-home');
    var wrap = el('div', 'home-wrap'), h2 = el('div', 'home2');
    var top = el('div', 'h2-top', '<button class="kick kick-btn" type="button" aria-label="Đổi tuần">Tuần ' + w.no + ' · ' + esc(u.unit) + ' ▾</button><h1>' + esc(w.en) + ' · ' + esc(u.topic) + '</h1>');
    top.querySelector('.kick-btn').onclick = function () { go('weeks'); };
    h2.appendChild(top);
    var g = el('div', 'h2-grid v2');
    g.appendChild(tile({ cls: 'big a', tc: '#E3262E', pic: picCover(u), label: 'Hôm nay · Ngày ' + nd, small: isDone(nd) ? 'Chơi lại' : '▶ Chạm để học', badge: isDone(nd) ? '✓' : '', state: isDone(nd) ? 'done' : 'now', onclick: function () { go('day', nd); } }));
    g.appendChild(tile({ cls: 'big b', tc: '#3BB273', pic: picArt('the_gioi_seed'), label: 'Bản đồ học', small: days().filter(isDone).length + '/' + days().length + ' ngày · ' + esc(u.unit), onclick: function () { go('map'); } }));
    g.appendChild(tile({ tc: '#7B5CD6', pic: picArt('ls_album'), label: 'Hộp ôn', small: S.weak.length ? S.weak.length + ' từ cần ôn' : 'Từ của tuần', badge: S.weak.length ? '🔁' : '', onclick: function () { go('box'); } }));
    g.appendChild(tile({ tc: '#F28C00', pic: picArt('gift_rubik', { fit: 'contain', bg: '#FFE9C7' }), label: 'Phòng đổi quà', small: '⭐ ' + starCount() + ' sao', onclick: function () { go('shop'); } }));
    g.appendChild(tile({ tc: '#2F6FD6', pic: picArt('ls_o_truyen_v3'), label: 'Thư viện', small: 'Sách · Truyện · Video', onclick: function () { go('lib'); } }));
    g.appendChild(tile({ tc: '#1FA5A0', pic: picArt('ban_do_seed_1'), label: 'Các tuần', small: '15 tuần', onclick: function () { go('weeks'); } }));
    g.appendChild(tile({ tc: '#D6428B', pic: picArt('ls_stickers', { bg: '#fff' }), label: 'Huy hiệu', small: 'Sắp có', cls: 'lock', soon: true }));
    g.appendChild(tile({ tc: '#8A94A0', pic: picArt('gift_so_tay', { fit: 'contain', bg: '#FFE4EC' }), label: 'Báo cáo', small: 'Sắp có', cls: 'lock', soon: true }));
    h2.appendChild(g); wrap.appendChild(h2); wrap.appendChild(vinhDanh()); scr.appendChild(wrap);
  };

  /* ================= Các tuần ================= */
  SCREENS.weeks = function (scr) {
    scr.classList.add('libscr');
    head(scr, '🗓️', 'Các tuần', '#1FA5A0', '15 tuần của Pre B');
    var g = el('div', 'lib-grid weeks');
    WEEKS.forEach(function (w) {
      var n = weekDoneCount(w.id), cur = w.id === uid();
      g.appendChild(tile({ tc: cur ? '#E3262E' : (w.art ? '#2F6FD6' : '#7B5CD6'), pic: picEmo(w.emo), label: 'Tuần ' + w.no + ' · ' + w.id, small: w.vn + (w.art ? ' ★' : ''),
        state: cur ? 'now' : '', badge: n >= 4 ? '✓' : (n ? n + '/4' : ''), aria: 'Tuần ' + w.no + ' ' + w.vn,
        onclick: function () { setWeek(w.id); } }));
    });
    scr.appendChild(g);
    scr.appendChild(el('p', 'scr-fine', 'Tuần có dấu ★ là bản đã có hình và giọng thật. Các tuần còn lại là bản dựng khung: hình và giọng đang là bản máy tạm, sẽ thay khi sản xuất hàng loạt.'));
  };

  /* ================= Bản đồ hành trình (chép khung bản đồ của Little Seed / Seedling) =================
     Một tranh vẽ tay khổ ngang 16:9, đường đất uốn qua tranh (toạ độ % dò từ dải đất trống trong tranh gốc),
     biển số cắm trên đường, bé (avatar) đứng ở biển đang học, sân khấu cuối đường dẫn sang tuần sau.
     Web nhà chỉ có các ngày học ở nhà: buổi học trên lớp thuộc web lớp nên KHÔNG chen vào đường đi này.
     Tranh nền là tranh của Little Seed / Seedling dùng tạm; khi có tranh bản đồ riêng của Pre B thì thay hai tệp assets/ui/map_*.webp. */
  var WORLD = {
    seed: { img: 'map_seed', end: [86.8, 26.5], board: [15.6, 90.8], poly: [[13.8,98.8],[15.7,98],[17.6,97.3],[19.4,96.6],[21.3,95.9],[23.2,95.3],[25.1,94.7],[27,94.1],[28.9,93.6],[30.8,93.1],[32.7,92.7],[34.6,92.1],[36.5,91.4],[38.3,90.6],[40.2,89.7],[42,88.8],[43.9,87.8],[45.7,86.8],[47.5,85.6],[49.2,84.1],[50.8,82.1],[52.1,79.7],[53,76.6],[53.2,73.3],[52.9,69.9],[51.9,67],[50.6,64.5],[49.1,62.4],[47.4,60.7],[45.7,59.3],[43.9,57.9],[42.1,56.6],[40.3,55.4],[38.6,54],[36.8,52.5],[35.2,50.6],[33.8,48.3],[32.8,45.4],[32.4,42.1],[32.7,38.8],[33.6,35.7],[34.7,33],[36.1,30.7],[37.8,28.9],[39.5,27.6],[41.4,26.4],[43.2,25.4],[45,24.3],[46.8,23.2],[48.7,22.4],[50.6,21.9],[52.5,21.7],[54.4,21.7],[56.4,21.5],[58.3,21.6],[60.2,21.9],[62.1,22.2],[64,22.8],[65.9,23.5],[67.7,24.3],[69.6,25.2],[71.5,26],[73.3,26.6],[75.3,26.9],[77.2,27],[79.1,27.1],[81,27.1],[82.9,27],[84.9,26.8],[86.8,26.5]] },
    canopy: { img: 'map_canopy', end: [86.6, 26.6], board: [36.5, 88.2], poly: [[36.7,99],[38.2,98],[39.6,96.6],[40.9,94.9],[42.1,92.9],[43.3,91],[44.5,89.1],[45.8,87.4],[47.2,86],[48.6,84.7],[50,83.2],[51.2,81.4],[52.3,79.2],[53,76.7],[53.2,73.8],[53,71],[52.4,68.4],[51.5,66.1],[50.3,64.1],[49,62.3],[47.7,60.8],[46.2,59.5],[44.8,58.3],[43.3,57.1],[41.8,56],[40.3,55],[38.8,54],[37.3,52.8],[35.9,51.4],[34.6,49.7],[33.5,47.6],[32.7,45.1],[32.4,42.4],[32.6,39.5],[33.1,36.9],[34,34.4],[35.1,32.3],[36.3,30.5],[37.7,28.9],[39.1,27.5],[40.5,26.2],[42,25.2],[43.5,24.2],[45.1,23.4],[46.7,22.8],[48.3,22.4],[49.9,22],[51.5,21.8],[53.1,21.7],[54.7,21.6],[56.3,21.5],[57.9,21.5],[59.5,21.8],[61.1,22],[62.7,22.4],[64.3,22.9],[65.9,23.5],[67.5,24.2],[69,24.9],[70.6,25.6],[72.2,26.2],[73.7,26.7],[75.3,26.9],[77,27],[78.6,27.1],[80.2,27.1],[81.8,27.1],[83.4,27],[85,26.8],[86.6,26.6]] }
  };
  var ZONE_C = ['#E3262E', '#F28C00', '#2F8F5B'];
  var SIGN_SHAPE = ['circle', 'diamond', 'square', 'circle'];
  /* điểm ở tỉ lệ f (0..1) chiều dài đường, và đoạn đường từ đầu tới đó */
  function roadTo(poly, f) {
    var tot = 0, i, seg = [];
    for (i = 1; i < poly.length; i++) { seg.push(Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1])); tot += seg[i - 1]; }
    var t = Math.max(0, Math.min(1, f)) * tot, acc = 0, pts = [poly[0]];
    for (i = 1; i < poly.length; i++) {
      if (acc + seg[i - 1] >= t) { var r = seg[i - 1] ? (t - acc) / seg[i - 1] : 0; pts.push([poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * r, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * r]); return pts; }
      acc += seg[i - 1]; pts.push(poly[i]);
    }
    return pts;
  }
  function roadD(pts) { return pts.map(function (p, k) { return (k ? 'L' : 'M') + (p[0] * 1.6).toFixed(2) + ' ' + (p[1] * 0.9).toFixed(2); }).join(' '); }
  function kidAva() {
    var a = {}; try { a = (JSON.parse(localStorage.getItem('pb_shop_p') || '{}')._shop || {}).ava || {}; } catch (e) { a = {}; }
    var c = a.c || 'bong'; return R + 'assets/qua/' + (a.o ? 'ava_' + c + '_' + a.o : 'kids_' + c + '_a') + '.webp';
  }
  SCREENS.map = function (scr) {
    var u = U(), w = wk(uid()), ds = days(), nd = nextDay(), i0 = wkIdx(uid());
    scr.classList.add('mapscr');
    var Wd = WORLD[i0 % 2 ? 'canopy' : 'seed'], zc = ZONE_C[i0 % 3], nDone = ds.filter(isDone).length, allDone = nDone === ds.length;
    var f = function (k) { return ds.length > 1 ? 0.13 + 0.74 * k / (ds.length - 1) : 0.5; };
    var pos = ds.map(function (n, k) { var p = roadTo(Wd.poly, f(k)); return p[p.length - 1]; });
    var last = -1; ds.forEach(function (n, k) { if (isDone(n)) last = k; });
    var wd = el('div', 'world'), sc = el('div', 'wscroll'), cv = el('div', 'wcanvas'); sc.appendChild(cv); wd.appendChild(sc);
    wd.style.setProperty('--wbg', 'url("' + UI + Wd.img + '.webp")');
    var road = roadD(Wd.poly);
    cv.innerHTML = '<svg class="wroad" viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden="true"><path d="' + road + '" class="edge"/><path d="' + road + '" class="sand"/>' +
      (last >= 0 ? '<path d="' + roadD(roadTo(Wd.poly, f(last))) + '" class="gold"/>' : '') + '<path d="' + road + '" class="dash"/></svg>';
    var bd = el('button', 'wboard', '<b>Tuần ' + w.no + '</b><span>' + esc(u.topic) + '</span>'); bd.type = 'button';
    bd.style.left = 'calc(' + pos[0][0] + '% - max(2.6cqw, 24px))'; bd.style.top = (pos[0][1] - 1.5) + '%'; bd.style.setProperty('--zc', zc); bd.onclick = function () { go('weeks'); };
    cv.appendChild(bd);
    var nowK = -1;
    ds.forEach(function (n, k) {
      var done = isDone(n), now = !allDone && n === nd; if (now) nowK = k;
      var b = el('button', 'sign ' + SIGN_SHAPE[k % 4] + (done ? ' done' : '') + (now ? ' now' : '') + (String(n).length > 1 ? ' n2' : ''),
        '<span class="sg-pole"></span><span class="sg-face"><b>' + (done ? '★' : n) + '</b></span>');
      b.type = 'button'; b.style.left = pos[k][0] + '%'; b.style.top = pos[k][1] + '%'; b.style.setProperty('--zc', zc); b.style.setProperty('--d', (k * 0.08).toFixed(2) + 's');
      b.setAttribute('aria-label', 'Ngày ' + n + (done ? ', đã xong' : '')); b.title = 'Ngày ' + n + ': ' + (u.days[n].tag || '');
      b.onclick = function () { go('day', n); };
      cv.appendChild(b);
    });
    var pv = WEEKS[i0 - 1], nx = WEEKS[i0 + 1];
    var fin = el('button', 'wfinal' + (allDone ? ' on' : ''), '<span aria-hidden="true">🏆</span><small>' + (nx ? 'Tuần sau' : 'Kết khoá') + '</small>'); fin.type = 'button';
    fin.style.left = Wd.end[0] + '%'; fin.style.top = Wd.end[1] + '%';
    if (nx) { fin.setAttribute('aria-label', 'Sang tuần sau: ' + nx.id); fin.onclick = function () { setWeek(nx.id); }; } else fin.style.cursor = 'default';
    cv.appendChild(fin);
    var me = pos[Math.max(0, nowK)], mp = allDone ? Wd.end : me;
    var wme = el('div', 'wme', '<img alt="" src="' + kidAva() + '">'); wme.style.left = mp[0] + '%'; wme.style.top = mp[1] + '%';
    if (mp[0] > 60 && !allDone) wme.classList.add('l');
    cv.appendChild(wme);
    var hud = el('div', 'whud');
    hud.innerHTML = '<span class="wh-name" style="--c:' + zc + '">' + esc(u.unit) + ' · ' + esc(u.topic) + '</span>' +
      '<span class="wh-prog"><i style="width:' + Math.round(100 * nDone / Math.max(1, ds.length)) + '%"></i><b>' + nDone + '/' + ds.length + ' ngày</b></span>';
    if (!allDone) {
      var gb = el('button', 'wh-go', '<b>▶ Học ngay!</b><span>Ngày ' + nd + ' · ' + ((u.days[nd].steps || []).length) + ' bước</span>'); gb.type = 'button'; gb.onclick = function () { go('day', nd); };
      hud.append(el('i', 'wh-brk'), gb);
    }
    wd.appendChild(hud);
    var bt = el('div', 'wbtns');
    function mb(ico, lb, fn) { var x = el('button', 'wmbtn', '<b aria-hidden="true">' + ico + '</b><span>' + lb + '</span>'); x.type = 'button'; x.onclick = fn; return x; }
    if (pv) bt.appendChild(mb('⬅️', 'Tuần trước', function () { setWeek(pv.id); }));
    bt.appendChild(mb('🗺️', 'Các tuần', function () { go('weeks'); }));
    if (nx) bt.appendChild(mb('➡️', 'Tuần sau', function () { setWeek(nx.id); }));
    wd.appendChild(bt);
    scr.appendChild(wd);
    var ml = el('div', 'maplist');
    ds.forEach(function (n) {
      ml.appendChild(tile({ tc: isDone(n) ? '#3BB273' : '#2F6FD6', pic: picCover(u), label: 'Ngày ' + n, small: isDone(n) ? 'Chơi lại' : (n === nd ? '▶ Hôm nay' : u.days[n].tag), state: isDone(n) ? 'done' : (n === nd ? 'now' : ''), badge: isDone(n) ? '✓' : '', onclick: function () { go('day', n); } }));
    });
    scr.appendChild(ml);
    /* điện thoại dọc: bản đồ cuộn ngang, tự cuộn tới ngày bé đang học */
    requestAnimationFrame(function () {
      var t = sc.querySelector('.sign.now') || [].slice.call(sc.querySelectorAll('.sign.done')).pop();
      if (t && sc.scrollWidth > sc.clientWidth + 4) sc.scrollLeft = Math.max(0, t.offsetLeft - sc.clientWidth / 2);
    });
  };

  /* ================= Trang ngày: thẻ trái + các ô "Bước" ================= */
  function goalText(u) {
    var f = u.frame || {};
    if (f.ask && f.ans) return f.ask + ' — ' + f.ans;
    if (f.ans) return f.ans;
    if (f.ask) return f.ask;
    return u.id === 'R1' || u.id === 'R2' ? 'Ôn lại những gì con đã học' : 'Nghe, nhìn và nói cùng Cô Hươu';
  }
  SCREENS.day = function (scr, n) {
    var u = U(), d = u.days[n], w = wk(uid()); scr.classList.add('dayscr');
    var steps = d.steps || [], done = isDone(n), total = steps.length, thieu = buocThieu(n), dau = thieu[0] || 1, dang = !done && thieu.length < total;
    var card = el('div', 'dy-card');
    var pic = picCover(u); pic.classList.add('dy-pic'); card.appendChild(pic);
    var body = el('div', 'dy-body');
    body.appendChild(pill('Tuần ' + w.no + ' · ' + u.unit + ' ' + u.topic + ' · Ngày web ' + n + '/60'));
    body.appendChild(el('h2', null, esc(u.topic) + ' · Ngày ' + n));
    body.appendChild(el('p', 'ls-goal', '<b>Hôm nay con học</b><br>' + esc(goalText(u))));
    var pr = el('div', 'ls-prog'); pr.innerHTML = '<i style="width:' + (done ? 100 : Math.round(100 * (total - thieu.length) / Math.max(1, total))) + '%"></i>'; body.appendChild(pr);
    var go1 = el('button', 'ls-gonext', '<b aria-hidden="true">▶</b> ' + (done ? 'Chơi lại: Bước 1' : dang ? 'Học tiếp: Bước ' + dau : 'Bắt đầu: Bước 1')); go1.type = 'button';
    go1.onclick = function () { playDay(n, dang ? dau : 0); }; body.appendChild(go1);
    body.appendChild(el('div', 'dy-parent', 'Bố mẹ: ' + total + ' bước ngắn, khoảng ' + (d.min || 12) + ' phút, bé chơi một mình. Ở bước có 🎤, ba mẹ ngồi cạnh nghe bé nói. Cần xem lại thì bấm “Ba mẹ”.'));
    card.appendChild(body);
    var tiles = el('div', 'dy-tiles');
    steps.forEach(function (s, i) {
      tiles.appendChild(tile({ tc: COL[s.t] || '#2F6FD6', pic: tilePic(s), label: 'Bước ' + (i + 1) + ' · ' + stepName(s), small: stepSmall(s), state: buocXong(n, i + 1) ? 'done' : (i + 1 === dau ? 'now' : ''), badge: buocXong(n, i + 1) ? '✓' : '', onclick: function () { playDay(n, i + 1); } }));
    });
    scr.append(card, tiles);   /* không thêm ô xám «Xong ngày» cho đủ hàng: tester báo là ô thừa */
  };

  /* ================= Vỏ khung bài học: bọc #pb-host ================= */
  function lessonShell(scr, run, onSteps, capText) {
    scr.classList.add('lessonscr');
    var wrap = el('div', 'ls-wrap'), host = el('div', 'pb-host'); host.id = 'pb-host';
    var bot = el('div', 'ls-bot'), cap = el('span', 'ls-cap', capText || '');
    function btn(emo, txt, fn) { var b = el('button', 'ls-b', '<b aria-hidden="true">' + emo + '</b>' + esc(txt)); b.type = 'button'; b.onclick = fn; return b; }
    var again = btn('🔁', 'Làm lại', function () { run(host, cap, true); });
    var stop = btn('⏹', 'Dừng tiếng', function () { PB.stopAudio(); });
    var listen = btn('🔊', 'Nghe lại', function () { if (PB.replayFn) { PB.stopAudio(); PB.replayFn(); } });
    listen.hidden = true; listen.classList.add('ls-listen'); PB.replayBtn = listen;
    var steps = btn('🗺️', 'Các bước', function () { PB.stopAudio(); onSteps(); });
    bot.append(steps, cap, listen, stop, again, el('span', 'ls-stars', '⭐ <b data-pbs-stars>0</b>'));
    if (PB.demoToggle && PB.demoOn) PB.demoToggle(bot, true);
    wrap.append(host, bot); scr.appendChild(wrap);
    run(host, cap, false);
    return host;
  }
  function leaveToDay(day) {
    var p = S.stack.pop();
    if (!p || p.name !== 'day' || p.arg !== day) { if (p) S.stack.push(p); p = { name: 'day', arg: day }; }
    S.cur = p; render();
  }
  function playDay(n, from) { go('play', { day: n, from: from || 0 }); }
  SCREENS.play = function (scr, a) {
    var cur = a.from || 0, total = (U().days[a.day].steps || []).length, daXong = isDone(a.day), hoc = a.day < 900 && a.to == null;
    function exit() { if (a.day === 999) back(); else leaveToDay(a.day); }
    lessonShell(scr, function (host, cap, restart) {
      PB.runDayG(host, a.day, {
        from: restart ? cur : (a.from || 0), to: a.to,
        onXong: hoc ? function (k) { ghiBuoc(a.day, k); } : null, thieu: hoc ? function () { return buocThieu(a.day); } : null,
        boQua: hoc && !daXong ? function (k) { return buocXong(a.day, k); } : null,
        onStep: function (k, s) { cur = k; cap.textContent = k === 0 ? 'Ngày ' + a.day + ' · Chào' : (k > total ? 'Ngày ' + a.day + ' · Tạm biệt' : 'Ngày ' + a.day + ' · Bước ' + k + '/' + total + ' · ' + stepName(s)); },
        onExit: function () { PB.stopAudio(); exit(); }
      });
    }, exit);
  };
  SCREENS.playgame = function (scr, a) {
    var g = U().games[a.game];
    lessonShell(scr, function (host, cap) {
      cap.textContent = 'Trò chơi · ' + g.name;
      PB.start(host, a.game, { day: a.day || 0, words: gameWords(a.game), onExit: function () { PB.stopAudio(); back(); } });
    }, back);
  };
  function gameWords(g) {
    var u = U(), r;
    if (u.words && u.words.length) return undefined;
    days().forEach(function (n) { (u.days[n].steps || []).forEach(function (s) { if (!r && s.t === 'game' && s.game === g && s.words) r = s.words; }); });
    return r;
  }

  /* ================= Hộp ôn ================= */
  function boxWords() {
    var u = U(), seen = {}, out = [];
    if (u.words && u.words.length) return u.words;
    days().forEach(function (n) { (u.days[n].steps || []).forEach(function (s) { (s.words || []).forEach(function (x) {
      if (typeof x === 'string' && !seen[x]) { seen[x] = 1; var o = PB.W && PB.W(x); if (o && o.act) out.push(o); }
    }); }); });
    return out.slice(0, 24);
  }
  SCREENS.box = function (scr) {
    var u = U(); scr.classList.add('boxscr');
    head(scr, '🗃️', 'Hộp ôn', '#7B5CD6', u.unit + ' ' + u.topic);
    var ws = boxWords();
    if (!ws.length) { scr.appendChild(el('p', 'scr-fine', 'Tuần này chưa có từ riêng. Con ôn lại ở Hộp ôn của các tuần trước nhé.')); return; }
    var g = el('div', 'bx-grid');
    ws.forEach(function (w) {
      var weak = S.weak.indexOf(w.w) >= 0 || S.weak.some(function (x) { return String(x).toLowerCase().indexOf(w.w) >= 0; });
      var b = el('button', 'bx-card' + (weak ? ' weak' : ''), '<span class="bx-pic"></span><b>' + esc(w.w) + '</b>' + (weak ? '<span class="ht-badge">🔁</span>' : ''));
      b.type = 'button';
      if (w.act) { var im = el('img'); im.alt = ''; im.src = PB.mediaUrl(w.act); b.querySelector('.bx-pic').appendChild(im); }
      b.onclick = function () { PB.stopAudio(); PB.sayWord(w); };
      g.appendChild(b);
    });
    scr.appendChild(g);
    var row = el('div', 'bx-row');
    var play = el('button', 'ls-gonext', '<b aria-hidden="true">🎈</b> Ôn bằng bong bóng'); play.type = 'button'; play.onclick = function () { PB.hubPlay('g1', 0); };
    row.appendChild(play); scr.appendChild(row);
    scr.appendChild(el('p', 'scr-fine', S.weak.length ? 'Bố mẹ: máy chưa nghe thấy bé nói ở: ' + esc(S.weak.join(' · ')) + '. Cho bé chơi lại các từ này nhé.' : 'Bố mẹ: chưa có từ nào cần ôn. Từ máy chưa nghe thấy bé nói sẽ được gom vào đây.'));
  };

  /* ================= Phòng đổi quà (mã mẫu của CES: ví sao, thú cưng, quái vật, avatar, vườn; js/pbs-qua.js) ================= */
  SCREENS.shop = function (scr) {
    scr.classList.add('shopscr');
    var host = el('div', 'pbq-host'); scr.appendChild(host);
    if (window.PBQ) { PBQ.mount(host); return; }
    host.appendChild(el('p', 'scr-fine', 'Chưa nạp được Phòng đổi quà. Con thử tải lại trang nhé.'));
  };

  /* ================= Thư viện ================= */
  function storyStep() {
    var u = U(), st = null;
    days().forEach(function (n) { (u.days[n].steps || []).forEach(function (s) { if (!st && s.t === 'truyen') st = s; }); });
    return st;
  }
  var VK = [['all', 'Tất cả'], ['song', '🎵 Bài hát'], ['story', '📖 Truyện'], ['dialogue', '💬 Hội thoại']];
  SCREENS.lib = function (scr) {
    var u = U(); scr.classList.add('libscr');
    head(scr, '📚', 'Thư viện', '#1FA5A0', u.unit + ' ' + u.topic);
    var g = el('div', 'lib-grid'), real = realArt(), hasBB = u.bigbook && u.bigbook.pages && u.bigbook.pages.length, hasRD = u.reader && u.reader.frames && u.reader.frames.length, sst = storyStep();
    if (hasBB) g.appendChild(tile({ tc: '#2F6FD6', pic: real ? picImg(u.bigbook.pages[0].img) : picArt('ls_o_truyen_v3'), label: 'Big book', small: u.bigbook.title || 'Big book', onclick: function () { go('viewer', 'bb'); } }));
    if (hasRD) g.appendChild(tile({ tc: '#7B5CD6', pic: real ? picImg(u.reader.frames[0].img) : picArt('cx_o_story'), label: 'Truyện đọc', small: u.reader.title || 'Reader', onclick: function () { go('viewer', 'rd'); } }));
    if (sst) g.appendChild(tile({ tc: '#F28C00', pic: picArt('ls_o_truyen_v1'), label: 'Truyện', small: (u.story && u.story.title) || 'Truyện khung', onclick: function () { storyRoom(sst); } }));
    g.appendChild(tile({ tc: '#E3262E', pic: picArt('cx_o_match'), label: 'Phòng game', small: Object.keys(u.games).length + ' loại', onclick: function () { go('games'); } }));
    scr.appendChild(g);

    /* Video: bài hát, truyện, hội thoại đã lọc (cả video đã dùng trong các ngày và video chưa dùng) */
    scr.appendChild(el('h3', 'sec-h', '🎬 Video bài hát, truyện, hội thoại'));
    var bar = el('div', 'vl-bar'), kinds = el('div', 'vl-chips'), scopes = el('div', 'vl-chips'), cnt = el('span', 'vl-cnt'), grid = el('div', 'vlib');
    function chip(box, label, on, fn) { var b = el('button', 'vl-chip' + (on ? ' on' : ''), esc(label)); b.type = 'button'; b.onclick = fn; box.appendChild(b); return b; }
    function fill() {
      kinds.innerHTML = ''; scopes.innerHTML = ''; grid.innerHTML = '';
      VK.forEach(function (k) { chip(kinds, k[1], S.lib.kind === k[0], function () { S.lib.kind = k[0]; fill(); }); });
      chip(scopes, 'Tuần này', S.lib.scope === 'this', function () { S.lib.scope = 'this'; fill(); });
      chip(scopes, 'Tất cả các tuần', S.lib.scope === 'all', function () { S.lib.scope = 'all'; fill(); });
      var ids = S.lib.scope === 'this' ? [uid()] : WEEKS.map(function (w) { return w.id; }), seen = {}, n = 0;
      ids.forEach(function (id) {
        var list = (id === uid() ? unitVideos() : ytList(id)).filter(function (v) { return (S.lib.kind === 'all' || v.kind === S.lib.kind) && !(S.lib.scope === 'all' && seen[v.id]); });
        if (!list.length) return;
        if (S.lib.scope === 'all') { var w = wk(id); grid.appendChild(el('h4', 'vl-h', 'Tuần ' + w.no + ' · ' + esc(w.id) + ' ' + esc(w.vn) + ' <small>' + list.length + ' video</small>')); }
        list.forEach(function (v) { seen[v.id] = 1; n++; grid.appendChild(xtVideo(v, { full: true })); });
      });
      if (!n) grid.appendChild(el('p', 'scr-fine', 'Chưa có video loại này ở tuần này. Chạm “Tất cả các tuần” để xem thêm.'));
      cnt.textContent = n + ' video'; refreshXt();
    }
    bar.append(kinds, scopes, cnt); scr.append(bar, grid); fill();
    scr.appendChild(el('p', 'scr-fine', 'Xem đủ 30 giây một video được +1 ⭐ (tối đa 3 ⭐ mỗi ngày). Video chạy từ YouTube, ba mẹ nên ngồi cạnh bé.'));
  };
  function storyRoom(st) { /* chạy bước truyện khung như một ngày riêng */
    var u = U(); if (!st) return;
    u.days[999] = { tag: 'Thư viện', min: 2, steps: [st] };
    go('play', { day: 999, from: 1, to: 2 });
  }
  SCREENS.games = function (scr) {
    var u = U(); scr.classList.add('libscr');
    head(scr, '🎮', 'Phòng game', '#E3262E', 'Chơi lẻ từng trò');
    var g = el('div', 'lib-grid games');
    Object.keys(u.games).forEach(function (k) {
      var gm = u.games[k], onDay = days().filter(function (n) { return (u.days[n].steps || []).some(function (s) { return s.t === 'game' && s.game === k; }); })[0];
      g.appendChild(tile({ tc: '#E3262E', pic: picArt(GAME_ART[k] || 'cx_o_match'), label: gm.name, small: 'Loại ' + gm.no + (onDay ? ' · ngày ' + onDay : ''), onclick: function () { PB.hubPlay(k, onDay || 0); } }));
    });
    scr.appendChild(g);
  };

  /* xem sách: big book và truyện đọc, chạm câu để nghe */
  SCREENS.viewer = function (scr, kind) {
    var u = U(); scr.classList.add('vwscr');
    var pages = kind === 'rd' ? ((u.reader && u.reader.frames) || []).map(function (p) { return { img: p.img, lines: [{ who: 'bong', text: p.text, clip: p.clip }] }; }) : ((u.bigbook && u.bigbook.pages) || []);
    var title = kind === 'rd' ? ((u.reader && u.reader.title) || 'Truyện đọc') : ((u.bigbook && u.bigbook.title) || 'Big book'), i = 0, tok = 0;
    head(scr, kind === 'rd' ? '📕' : '📖', title, kind === 'rd' ? '#7B5CD6' : '#2F6FD6');
    if (!pages.length) { scr.appendChild(el('p', 'scr-fine', 'Tuần này chưa có sách này.')); return; }
    var fig = el('figure', 'vw-page'), bar = el('div', 'vw-bar');
    var prev = el('button', 'ls-b', '<b aria-hidden="true">◀</b>'), next = el('button', 'ls-b', '<b aria-hidden="true">▶</b>'), say = el('button', 'ls-b green', '<b aria-hidden="true">🔊</b>Nghe');
    var cnt = el('span', 'vw-cnt');
    [prev, next, say].forEach(function (b) { b.type = 'button'; });
    bar.append(prev, cnt, next, say); scr.append(fig, bar);
    function show() {
      tok++; PB.stopAudio(); fig.innerHTML = '';
      var p = pages[i], im = el('img'); im.alt = ''; im.src = PB.mediaUrl(p.img); fig.appendChild(im);
      var cap = el('figcaption', 'vw-cap');
      p.lines.forEach(function (l) {
        var b = el('button', 'vw-line', esc(l.text)); b.type = 'button';
        b.onclick = function () { tok++; PB.stopAudio(); b.classList.add('now'); PB.playLine(l).then(function () { b.classList.remove('now'); }); };
        cap.appendChild(b);
      });
      fig.appendChild(cap); cnt.textContent = (i + 1) + ' / ' + pages.length;
      prev.disabled = i === 0; next.disabled = i === pages.length - 1;
    }
    prev.onclick = function () { if (i > 0) { i--; show(); } };
    next.onclick = function () { if (i < pages.length - 1) { i++; show(); } };
    say.onclick = async function () {
      var my = ++tok; PB.stopAudio(); var ls = fig.querySelectorAll('.vw-line');
      for (var k = 0; k < pages[i].lines.length; k++) {
        if (my !== tok) return; ls[k] && ls[k].classList.add('now');
        await PB.playLine(pages[i].lines[k]); ls[k] && ls[k].classList.remove('now'); await PB.wait(120);
      }
    };
    show();
  };

  /* ================= Ba mẹ ================= */
  SCREENS.parent = function (scr) {
    var u = U(), w = wk(uid()); scr.classList.add('parscr');
    head(scr, '❓', 'Ba mẹ', '#2F6FD6', u.unit + ' ' + u.topic);
    var box = el('div', 'par-box');
    box.innerHTML = '<h3>Bé học thế nào ở nhà</h3><ul>' +
      '<li>Mỗi ngày web có một dãy bước ngắn. Bé chạm <b>▶ Bắt đầu</b> rồi chơi lần lượt, hoặc chạm một ô “Bước” để vào thẳng bước đó.</li>' +
      '<li>Bước có 🎤: bé nói to khi ô ghi âm sáng. Nếu máy không nghe thấy, Cô Hươu nhắc, câu đó quay lại ở lượt sau, và lần sau có khung xám gợi ý.</li>' +
      '<li>Cô Hươu nói tiếng Việt và tiếng Anh theo từng giai đoạn: ít tiếng Việt dần khi bé quen.</li>' +
      '<li>Từ máy chưa nghe thấy bé nói được gom vào <b>Hộp ôn</b>.</li>' +
      '<li>Bản đồ chỉ có bốn ngày học ở nhà của tuần. Hai buổi học trên lớp với cô nằm ở web lớp; cô gửi ba mẹ vài câu hỏi 1 phút để hỏi bé buổi tối.</li></ul>' +
      '<h3>Bốn ngày của ' + esc(u.unit) + '</h3>';
    days().forEach(function (n) {
      var d = u.days[n], det = el('details', 'par-day');
      var items = (d.steps || []).map(function (s, i) { return '<li><b>Bước ' + (i + 1) + ' · ' + esc(stepName(s)) + '</b>' + (s.label ? ': ' + esc(String(s.label).replace(/^Bố mẹ:\s*/, '')) : '') + '</li>'; }).join('');
      det.innerHTML = '<summary>Ngày ' + n + ' · ' + (d.steps || []).length + ' bước</summary><ol>' + items + '</ol>';
      box.appendChild(det);
    });
    scr.appendChild(box);
    scr.appendChild(el('p', 'pb-fine', w.art
      ? '<b>Hình và giọng thật của đợt 1</b> (còn vài câu ghép từ vẫn là giọng máy tạm).'
      : '<b>Bản dựng khung.</b> Hình là hình máy tạm, giọng là giọng máy của trình duyệt (bấm một lần để có tiếng). Sẽ thay bằng hình và giọng thật khi chạy sản xuất hàng loạt.'));
    if (PB.demoToggle && PB.demoOn) PB.demoToggle(scr, false);
  };

  /* ================= Thanh trái, thanh Xem thêm ================= */
  var NAV = [['home', '🏠', 'Trang chủ', 'c1'], ['map', '🗺️', 'Bản đồ', 'c2'], ['box', '🗃️', 'Hộp ôn', 'c3'], ['shop', '🎁', 'Đổi quà', 'c4'], ['lib', '📚', 'Thư viện', 'c6'],
    ['back', '↩️', 'Quay lại', 'c5'], ['parent', '❓', 'Ba mẹ', 'c1'], ['sound', '🔊', 'Tiếng', 'c3']];
  /* mở bằng link riêng của bé (js/pbs-may-chu.js): thêm mục xem Bảng của con */
  if (window.PB_MAYCHU) NAV.splice(5, 0, ['bang', '📋', 'Bảng của con', 'c3']);
  function buildSide() {
    var side = el('nav', 'side'); side.setAttribute('aria-label', 'Menu');
    side.innerHTML = '<div class="sd-logo"><img src="' + R + 'assets/huou.webp" alt=""></div><div class="sd-brand">Pre B<br>Anh – Trung</div>' +
      '<div class="sd-kid"><span class="av" aria-hidden="true">🧒</span><span class="nm">' + esc((window.PB_KID && window.PB_KID.ten) || 'Bé') + '</span><span class="star-count">⭐ <b data-pbs-stars>0</b></span></div>';
    NAV.forEach(function (n) {
      var b = el('button', 'sd-btn ' + n[3], '<i aria-hidden="true">' + n[1] + '</i>' + esc(n[2])); b.type = 'button'; b.dataset.go = n[0];
      b.onclick = function () {
        killSplash();
        if (n[0] === 'back') { PB.stopAudio(); back(); }
        else if (n[0] === 'sound') toggleSound();
        else if (n[0] === 'bang') window.PB_MAYCHU.bang();
        else go(n[0]);
      };
      side.appendChild(b);
    });
    return side;
  }
  function toggleSound() {
    var p = document.getElementById('pbs-sound');
    if (p) { p.remove(); return; }
    p = el('div', 'sd-pop'); p.id = 'pbs-sound';
    p.innerHTML = '<b>Giọng đọc</b><div><button type="button" data-r="0.7">🐢 Chậm</button><button type="button" data-r="0.85">🙂 Vừa</button></div>';
    [].forEach.call(p.querySelectorAll('button'), function (b) {
      if (Math.abs((PB.rate || 0.85) - +b.dataset.r) < 0.01) b.classList.add('on');
      b.onclick = function () { PB.rate = +b.dataset.r; lsSet('pb_rate', PB.rate); p.remove(); PB.speakTTS('Hello!'); };
    });
    S.root.appendChild(p);
  }

  /* Thanh Xem thêm: Truyện đọc, Big book, rồi mọi video YouTube của tuần (bài hát, truyện, hội thoại).
     Bé chạm thẻ video thì mở cửa sổ phát (PB.ytModal). Sao của video: mỗi video xem đủ 30 giây (hoặc hết nếu ngắn hơn) +1 sao,
     tối đa 3 sao mỗi ngày, mỗi video một lần trong ngày; sang ngày mới tính lại (chốt như web Little Seed). */
  var XT_MAX = 3;
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function xtIds() { if (S.xt.d !== dayKey()) { S.xt.d = dayKey(); S.xt.ids = []; } return S.xt.ids; }
  function refreshXt() {
    var ids = xtIds(), c = document.querySelector('#pbs-xt .xt-day');
    if (c) { c.textContent = '⭐ ' + ids.length + '/' + XT_MAX; c.title = 'Sao từ video Xem thêm hôm nay'; c.classList.toggle('full', ids.length >= XT_MAX); }
    [].forEach.call(document.querySelectorAll('.xt-card.vid'), function (b) { b.classList.toggle('got', ids.indexOf(b.dataset.id) >= 0); });
  }
  PB.xtReward = function (v) {
    var ids = xtIds();
    if (ids.indexOf(v.id) >= 0) return { already: true, n: ids.length, max: XT_MAX };
    if (ids.length >= XT_MAX) return { full: true, n: ids.length, max: XT_MAX };
    ids.push(v.id); S.xt.total = (S.xt.total || 0) + 1; lsSet('pb_xt', S.xt);
    refreshStars(); refreshXt();
    return { got: true, n: ids.length, max: XT_MAX };
  };
  var XT_KIND = { song: ['Bài hát', '🎵', 'k-song'], story: ['Truyện video', '📖', 'k-story'], dialogue: ['Hội thoại', '💬', 'k-dlg'] };
  function xtLen(v) { if (!v.len) return ''; var n = v.len | 0; return (v.approx ? '~' : '') + Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
  function xtVideo(v, o) {
    var k = XT_KIND[v.kind] || XT_KIND.song;
    var c = el('button', 'xt-card vid ' + k[2]); c.type = 'button'; c.title = v.title || ''; c.dataset.id = v.id;
    var th = el('div', 'xt-thumb', '<span class="xt-emo" aria-hidden="true">' + k[1] + '</span>');
    var im = el('img'); im.alt = ''; im.loading = 'lazy'; im.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/mqdefault.jpg';
    im.onerror = function () { im.remove(); };
    th.appendChild(im); th.appendChild(el('i', 'xt-play', '▶')); th.appendChild(el('i', 'xt-star', '⭐'));
    var ln = xtLen(v); if (ln) th.appendChild(el('span', 'xt-len', ln));
    c.append(th, el('span', 'xt-tag', k[0]), el('span', 'xt-cap', esc(v.title || '')));
    if (o && o.full) c.appendChild(el('span', 'xt-ch', esc(v.channel || '') + (v.day ? ' · bài ngày ' + v.day : '')));
    c.onclick = function () { if (PB.ytModal) PB.ytModal(v); };
    return c;
  }
  function ytList(id) { return (window.PB_YT && window.PB_YT[id]) || []; }
  /* Video của tuần đang mở: video chưa dùng trong các ngày (đã lọc) đứng trước, rồi video đã dùng trong các bước ngày. */
  function unitVideos() {
    var u = U(), seen = {}, out = [], inDay = [];
    days().forEach(function (n) { (u.days[n].steps || []).forEach(function (s) { var v = s.t === 'yt' && s.video; if (v && v.id && inDay.indexOf(v.id) < 0) { inDay.push(v.id); } }); });
    ytList(uid()).forEach(function (v) { if (v.id && !seen[v.id] && inDay.indexOf(v.id) < 0) { seen[v.id] = 1; out.push(v); } });
    days().forEach(function (n) { (u.days[n].steps || []).forEach(function (s) { var v = s.t === 'yt' && s.video; if (v && v.id && !seen[v.id]) { seen[v.id] = 1; var e = ytList(uid()).filter(function (x) { return x.id === v.id; })[0]; out.push(e || Object.assign({ day: n }, v)); } }); });
    return out;
  }
  function buildXt() {
    var u = U(), x = el('div', 'xt'); x.id = 'pbs-xt';
    var more = unitVideos();
    var hasBB = u.bigbook && u.bigbook.pages && u.bigbook.pages.length, hasRD = u.reader && u.reader.frames && u.reader.frames.length;
    var h = el('button', 'xt-h', '<b>Xem thêm</b><span class="xt-hint">' + (more.length ? 'Sách · ' + more.length + ' video' : 'Sách · Truyện') + '</span>' + (more.length ? '<span class="xt-day"></span>' : '') + '<i class="xt-arrow" aria-hidden="true">▲</i>'); h.type = 'button';
    h.onclick = function () { x.classList.toggle('open'); };
    var row = el('div', 'xt-row');
    function card(thumb, tag, cap, fn) {
      var c = el('button', 'xt-card'); c.type = 'button'; c.onclick = fn;
      c.appendChild(thumb); c.appendChild(el('span', 'xt-tag', esc(tag))); c.appendChild(el('span', 'xt-cap', esc(cap))); return c;
    }
    function th(path) { var t = el('div', 'xt-thumb'), im = el('img'); im.alt = ''; im.loading = 'lazy'; im.src = PB.mediaUrl(path); t.appendChild(im); return t; }
    if (hasRD) row.appendChild(card(th(u.reader.frames[0].img), 'Truyện đọc', u.reader.title || 'Reader', function () { go('viewer', 'rd'); }));
    if (hasBB) row.appendChild(card(th(u.bigbook.pages[0].img), 'Big book', u.bigbook.title || 'Big book', function () { go('viewer', 'bb'); }));
    more.forEach(function (v) { row.appendChild(xtVideo(v)); });
    if (!row.children.length) row.appendChild(el('div', 'xt-card empty', '<div class="xt-thumb slot">🎵</div><span class="xt-tag">Sắp có</span><span class="xt-cap">Tuần này chưa có video</span>'));
    x.append(h, row); setTimeout(refreshXt, 0); return x;
  }

  /* ================= Đổi tuần ================= */
  async function setWeek(id, o) {
    o = o || {};
    var w = wk(id); if (!w) return;
    PB.stopAudio(); PB.newRun();
    if (w.real) { location.href = realUrl(); return; }
    killSplash();
    try { await PB.loadUnitG(id); } catch (e) { alert('Chưa tải được tuần này. Con thử lại sau nhé.'); return; }
    lsSet('pb_last_unit', id);
    load(); document.title = 'Pre B · web nhà · ' + id + ' ' + PB.unit.topic;
    try { history.replaceState(null, '', location.pathname + '?u=' + id + (S.demo ? '&thu=1' : '')); } catch (e) { /* bỏ qua */ }
    var old = document.getElementById('pbs-xt'), nx = buildXt(); if (old) old.replaceWith(nx); else S.root.appendChild(nx);
    S.stack = []; S.cur = { name: 'home' }; render();
  }

  /* ================= Dựng vỏ ================= */
  PB.hub = function (app, o) {
    o = o || {};
    load();
    document.body.classList.add('pbs-on');
    app.innerHTML = '';
    var root = el('div', 'pbs'); S.root = root;
    root.appendChild(buildSide());
    var main = el('main', 'pbs-main'), scr = el('section', 'screen'); scr.id = 'pbs-screen'; S.scr = scr;
    main.appendChild(scr); root.appendChild(main); root.appendChild(buildXt());
    app.appendChild(root);
    S.stack = []; S.cur = { name: 'home' }; render();
    if (!o.skipSplash) splash();
    PB.shellReady = true;
  };
  PB.hubDay = function (day, from) { killSplash(); go('play', { day: +day, from: from || 0 }); };
  PB.hubPlay = function (game, day) { killSplash(); go('playgame', { game: game, day: day || 0 }); };
  PB.hubWeek = setWeek;
  PB.go = go;
  PB.totalStars = starCount; PB.totalDays = dayCount; PB.refreshStars = refreshStars; PB.goHome = function () { go('home'); };

  /* ================= Chế độ thử (chỉ khi mở với ?thu=1): giả lập "máy không nghe thấy" để xem vòng lại ================= */
  (function () {
    var rec = PB.record, n = 0, on = false;
    if (!rec) return;
    PB.record = async function (ms) {
      var r = await rec.call(PB, ms);
      if (!on) return r;
      n++;
      if (n % 3 === 1) return { url: null, heard: 'none' };
      return { url: r && r.url, heard: (r && r.heard === 'nomic') ? 'ok' : (r && r.heard) };
    };
    PB.demoToggle = function (host, short) {
      var l = document.createElement('label'); l.className = 'pb-fine pb-sim';
      l.innerHTML = '<input type="checkbox" id="pb-sim"' + (on ? ' checked' : '') + '> <b>🧪 Chế độ thử</b> <span>(giả lập máy không nghe thấy)</span>';
      host.appendChild(l);
      l.querySelector('input').onchange = function (e) { on = e.target.checked; n = 0; };
    };
  })();

  /* ================= Khởi động ================= */
  PB.bootS = async function () {
    var app = document.getElementById('app'); if (!app) return;
    var q = new URLSearchParams(location.search), id = (q.get('u') || lsGet('pb_last_unit', 'O') || 'O').toUpperCase(), ngay = q.get('ngay');
    S.demo = q.has('thu'); PB.demoOn = S.demo;
    if (!wk(id)) id = 'O';
    if (wk(id).real) { location.replace(realUrl()); return; }
    try { await PB.loadUnitG(id); } catch (e) { app.textContent = 'Chưa tải được bài. Con thử lại sau nhé.'; return; }
    lsSet('pb_last_unit', id);
    document.title = 'Pre B · web nhà · ' + id + ' ' + PB.unit.topic;
    PB.hub(app, { skipSplash: !!ngay || q.has('skip') });
    if (ngay && PB.unit.days[ngay]) PB.hubDay(+ngay, q.get('buoc') ? +q.get('buoc') : 0);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', PB.bootS); else PB.bootS();
})();
