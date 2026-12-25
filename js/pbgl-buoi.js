/* Pre B · web lớp bản tổng quát (tranh từ thay cho màu): khung màn chiếu, đồng hồ và công cụ cô giữ nguyên bản U11; các khối (doors, vanish, wheel, tpr, pull, bag, fix, real, oxv, bb, story, pair, sound...) viết lại theo tranh từ.
   File này được GHÉP bởi tools/build_lop_engine.py, đừng sửa tay: sửa tools/pbgl_kinds.js rồi chạy lại. */
(function () {
  'use strict';
  var PB = window.PB = window.PB || {};
  var el = PB.el, esc = PB.esc;
  var L = PB.lop = {};
  function U() { return PB.unit; }
  function LD() { return PB.unit.lop; }
  function W(w) { var o = PB.W(w); return o && (o.act || o.snd) ? o : null; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var seqId = 0;   /* mỗi lần bấm nghe mới huỷ chuỗi nghe cũ, không để hai giọng chồng nhau */
  function stopAll() { seqId++; PB.stopAudio(); }
  function say(text, clip) { stopAll(); return PB.playLine({ text: text, clip: clip }); }
  function sayW(w) { stopAll(); var o = W(w); return o ? PB.sayWord(o) : PB.playLine({ text: w }); }
  function pl(text, clip) { return function () { return PB.playLine({ text: text, clip: clip }); }; }
  function pw(w) { return function () { var o = W(w); return o ? PB.sayWord(o) : PB.playLine({ text: w }); }; }
  function pln(l) { return function () { return PB.playLine(l); }; }
  /* Phát lần lượt các bước; dừng nếu có lần nghe mới hoặc đã tắt chiếu. */
  async function runSeq(api, steps, gap) {
    stopAll(); var my = seqId;
    for (var k = 0; k < steps.length; k++) {
      if (my !== seqId || !api.alive()) return;
      await steps[k](); if (my !== seqId || !api.alive()) return; await PB.wait(gap == null ? 250 : gap);
    }
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function btn(label, icon, fn, cls) {
    var b = el('button', 'pbl-btn' + (cls ? ' ' + cls : ''), '<b aria-hidden="true">' + icon + '</b><span>' + esc(label) + '</span>');
    b.type = 'button'; if (fn) b.onclick = fn; return b;
  }
  function actPic(w) { var d = PB.actPic(W(w)); d.classList.add('pbl-act'); return d; }
  function chipWords(ws) {
    var r = el('span', 'pbl-words');
    (ws || []).forEach(function (w) { var c = el('span', 'pbl-wd'); c.appendChild(document.createTextNode(w)); r.appendChild(c); });
    return r;
  }

  /* ---------- bậc vai: ai đang nói ---------- */
  var ROLE = { co: ['👩', 'Cô mẫu', 1], lop: ['👥', 'Cả lớp', 2], doi: ['👫', 'Đôi bạn', 3], mot: ['🧒', 'Con một mình', 4], dan: ['⭐', 'Con dẫn', 5] };
  function roleChips(roles) {
    var r = el('div', 'pbl-roles');
    (roles || []).forEach(function (k, i) {
      if (i) r.appendChild(el('i', 'arr', '›'));
      r.appendChild(el('span', 'pbl-role l' + ROLE[k][2], '<b aria-hidden="true">' + ROLE[k][0] + '</b>' + esc(ROLE[k][1])));
    });
    return r;
  }
  function topLevel(b) { return Math.max.apply(null, (b.roles || ['co']).map(function (k) { return ROLE[k][2]; })); }
  /* Câu hoặc con chưa nói được: cô bấm 🔁 để gọi lại ở lượt sau, không bỏ qua (dùng chung cả buổi) */
  var AGAIN = [], againHook = null, huouN = 0;
  function nextHuou() {   /* lời Cô Hươu: mỗi lần một thứ tiếng, 2 Anh : 1 Việt */
    var ls = LD().huouLines || [], want = (++huouN % 3 === 0) ? 'vi' : 'en';
    var pool = ls.filter(function (x) { return x[0] === want; }); return pool.length ? pool[huouN % pool.length] : ['en', 'Again! Your turn!'];
  }
  function playHuou(h) { return PB.playLine({ text: h[1], who: 'huou', lang: h[0] }); }

  /* ---------- khung chiếu lớp ---------- */
  var openCount = 0;
  /* H (không bắt buộc): các chỗ gắn sẵn của khung trang (stage, cue, bar, rolebar, clock, panelHost, ov, exitFull).
     Có H thì màn chiếu nằm ngay trong khung bảng dạy; không có thì mở toàn màn hình như trước. */
  function openScreen(block, sess, onClose, H) {
    var inline = !!H, ov, clock, rolebar, tools = el('div', 'pbl-tools'), stage, cue, bar;
    if (!inline) {
      ov = el('div', 'pbl-screen');
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Chiếu lớp: ' + block.title);
      var top = el('div', 'pbl-top');
      var ttl = el('div', 'pbl-ttl', '<span class="k">' + esc(KIND[block.kind] || '') + '</span><b>' + esc(block.title) + '</b>');
      clock = el('span', 'pbl-clock', '⏱ ' + mmss(block.min * 60));
      var exit = btn('Tắt chiếu', '✕', function () { close(); }, 'ghost'); exit.title = 'Phím B hoặc Esc';
      top.append(ttl, clock, exit);
      rolebar = el('div', 'pbl-rolebar'); stage = el('div', 'pbl-stage'); cue = el('div', 'pbl-cue'); bar = el('div', 'pbl-bar');
      rolebar.append(roleChips(block.roles), tools);
      ov.append(top, rolebar, stage, cue, bar);
      document.body.appendChild(ov); document.body.classList.add('pbl-lock'); openCount++;
    } else {
      ov = H.ov; clock = H.clock; rolebar = H.rolebar; stage = H.stage; cue = H.cue; bar = H.bar;
      stage.innerHTML = ''; bar.innerHTML = ''; cue.innerHTML = ''; rolebar.innerHTML = '';
      clock.textContent = '⏱ ' + mmss(block.min * 60); clock.classList.remove('over');
      rolebar.append(roleChips(block.roles), tools);
    }
    var left = block.min * 60, alive = true;
    var tm = setInterval(function () {
      left--; clock.textContent = left >= 0 ? '⏱ ' + mmss(left) : '⏱ +' + mmss(-left);
      clock.classList.toggle('over', left < 0);
    }, 1000);
    function dispose() { /* dừng khối này mà không gọi onClose (khi cô chuyển sang khối khác) */
      if (!alive) return; alive = false; clearInterval(tm); PB.stopAudio(); document.removeEventListener('keydown', onKey, true);
    }
    function close() {
      if (!alive) return; dispose();
      if (!inline) { ov.remove(); if (--openCount <= 0) document.body.classList.remove('pbl-lock'); }
      if (onClose) onClose();
    }
    function onKey(e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      var k = e.key;
      if (k === 'Escape' && panel && !panel.hidden) { e.preventDefault(); panel.hidden = true; return; }
      if (inline) { if (k === 'Escape' && H.exitFull) { H.exitFull(); } }
      else if (k === 'Escape' || k === 'b' || k === 'B') { e.preventDefault(); close(); return; }
      var role = (k === 'ArrowRight' || k === ' ' || k === 'Enter') ? 'next' : (k === 'ArrowLeft' ? 'prev' : null);
      if (!role) return;
      var t = bar.querySelector('[data-role="' + role + '"]:not(:disabled)');
      if (t) { e.preventDefault(); t.click(); }
    }
    document.addEventListener('keydown', onKey, true);
    var api = {
      block: block, sess: sess, stage: stage, close: close, dispose: dispose,
      alive: function () { return alive; },
      bar: function (list) {
        bar.innerHTML = '';
        list.forEach(function (x) {
          if (!x) return;
          var b = btn(x.label, x.icon, x.fn, x.cls); if (x.role) b.dataset.role = x.role; if (x.disabled) b.disabled = true;
          bar.appendChild(b);
        });
        var first = bar.querySelector('.primary'); if (first && document.activeElement === document.body) first.focus({ preventScroll: true });
      },
      cue: function (html) {
        var lead = block.lead ? '<span class="pbl-leadline">⭐ <b>' + ((block.roles || []).indexOf('dan') >= 0 ? 'Con dẫn' : 'Con chọn') + ':</b> ' + esc(block.lead) + '</span>' : '';
        cue.innerHTML = (html || '') + lead; cue.hidden = !(html || lead);
      }
    };
    /* công cụ cô: 🪜 thang gợi ý 5 bậc + lời Cô Hươu; 🔁 gọi lại sau; 📋 danh sách vòng lại */
    var panel = el('div', 'pbl-panel'); panel.hidden = true; (inline ? H.panelHost : ov).appendChild(panel);
    function openPanel(title, node) {
      panel.innerHTML = ''; var h = el('div', 'pbl-ph', '<b>' + esc(title) + '</b>'), x = btn('Đóng', '✕', function () { panel.hidden = true; }, 'ghost');
      h.appendChild(x); panel.append(h, node); panel.hidden = false; x.focus({ preventScroll: true });
    }
    function flash(msg) { var t = el('div', 'pbl-toast', esc(msg)); (inline ? H.panelHost : ov).appendChild(t); setTimeout(function () { t.remove(); }, 2200); }
    function labelNow() {
      var e = stage.querySelector('.pbl-q, .pbl-word, .pbl-ln.now, .pbl-ln, .pbl-wordbtn.lit, .pbl-bubble');
      var t = e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; return (t || block.title).slice(0, 60);
    }
    var hintB = btn('Gợi ý', '🪜', function () {
      var box = el('div', 'pbl-pbody'), ol = el('ol', 'pbl-ladder');
      (LD().hint || []).forEach(function (h) {
        var li = el('li'), b = el('button', 'pbl-step', '<b>' + esc(h[0]) + '</b><span>' + esc(h[1]) + '</span>'); b.type = 'button';
        b.onclick = function () { b.classList.toggle('on'); }; li.appendChild(b); ol.appendChild(li);
      });
      box.append(el('p', 'pbl-ptxt', 'Khi con chưa nói được, đi từ bậc 1 lên. Chạm một bậc để đánh dấu đã dùng.'), ol);
      var hl = el('div', 'pbl-huou'); hl.appendChild(el('p', 'pbl-ptxt', 'Cô Hươu nói (mỗi lần một thứ tiếng, thường 2 câu Anh : 1 câu Việt):'));
      (LD().huouLines || []).forEach(function (h) {
        var b = btn(h[1], h[0] === 'vi' ? '🇻🇳' : '🇬🇧', function () { stopAll(); playHuou(h); }, 'ghost'); hl.appendChild(b);
      });
      box.appendChild(hl); openPanel('Thang gợi ý và lời Cô Hươu', box);
    }, 'ghost small');
    var markB = btn('Gọi lại sau', '🔁', function () { var lb = labelNow(); AGAIN.push({ label: lb, block: block.title }); refresh(); flash('🔁 Đã ghi: ' + lb); if (againHook) againHook(); }, 'ghost small');
    var trayB = btn('Vòng lại', '📋', function () {
      var box = el('div', 'pbl-pbody'), h = nextHuou();
      box.appendChild(el('p', 'pbl-ptxt', 'Gọi lại từng mục ở lượt sau, dùng bậc gợi ý cao hơn lần trước. Không bỏ qua mục nào.'));
      var hb = btn(h[1], h[0] === 'vi' ? '🇻🇳' : '🇬🇧', function () { stopAll(); playHuou(h); }, 'ghost'); box.appendChild(el('p', 'pbl-ptxt', 'Cô Hươu nói: ')); box.lastChild.appendChild(hb);
      var ul = el('ul', 'pbl-again');
      AGAIN.forEach(function (a, i) {
        var li = el('li', null, '<span>' + esc(a.label) + '<small> · ' + esc(a.block) + '</small></span>');
        if (/^[A-Za-z]/.test(a.label)) li.appendChild(btn('Nghe', '🔊', function () { stopAll(); PB.playLine({ text: a.label }); }, 'ghost small'));
        li.appendChild(btn('Đã nói', '✓', function () { AGAIN.splice(i, 1); refresh(); trayB.click(); if (againHook) againHook(); }, 'small'));
        ul.appendChild(li);
      });
      box.appendChild(ul); openPanel('Gọi lại ở lượt sau (' + AGAIN.length + ')', box);
    }, 'ghost small');
    function refresh() { trayB.hidden = !AGAIN.length; trayB.querySelector('span').textContent = 'Vòng lại (' + AGAIN.length + ')'; }
    tools.append(hintB, markB, trayB); refresh();
    (KINDS[block.kind] || KINDS.close)(api);
    return api;
  }
  var KIND = { hello: 'Nghi thức', song: 'Bài hát', oxv: 'Ôn xoay vòng', real: 'Từ lõi', tpr: 'Trò chơi lớp 4 · Cô Hươu nói', bb: 'Big book', vanish: 'Trò chơi lớp 2 · Cái gì biến mất?',
    doors: 'Trò chơi lớp 1 · Ba cánh cửa', wheel: 'Trò chơi lớp 3 · Vòng quay đồng thanh', pull: 'Trò chơi lớp 5 · Cô kéo lớp hô', bag: 'Trò chơi lớp 6 · Túi bí mật', fix: 'Trò chơi lớp 10 · Sửa lỗi giúp Puppy',
    story: 'Truyện khung', pair: 'Đóng vai theo cặp', sound: 'Sân âm', intro: 'Mở đầu', test: 'Kiểm tra nhanh', interview: 'Phỏng vấn', close: 'Kết buổi' };

  var KINDS = {};
  function nav(api, i, n, nextLabel, fnNext, fnPrev, extra) {
    var l = [{ label: 'Quay lại', icon: '◀', fn: fnPrev, role: 'prev', disabled: i <= 0 }];
    (extra || []).forEach(function (x) { l.push(x); });
    l.push({ label: i >= n - 1 ? 'Xong' : (nextLabel || 'Lượt sau'), icon: i >= n - 1 ? '✔' : '▶', fn: i >= n - 1 ? api.close : fnNext, role: 'next', cls: 'primary' });
    return l;
  }
  function dots(n, i) { var d = el('div', 'pbl-dots'); for (var k = 0; k < n; k++) d.appendChild(el('i', k === i ? 'cur' : (k < i ? 'on' : ''))); return d; }
  /* ====== các khối buổi lớp bản tổng quát (tranh từ thay màu) — chèn vào pbgl-buoi.js bởi build_lop_engine.py ====== */
  var COM = function () { return window.PBD.common; };
  function tprOf(w) { return (COM().tpr || {})[w] || {}; }
  function sent(w) { return PB.sentence(w); }
  function pickN(arr, n) { var o = []; var p = PB.shuffle(arr); while (o.length < n && arr.length) { if (!p.length) p = PB.shuffle(arr); o.push(p.shift()); } return o; }
  function sub(t, w) { return PB.fixQ(String(t).replace(/\{w\}/g, w).replace(/\{on\}/g, (COM().on || {})[w] || ('On the ' + w + '!'))); }
  function wordCol(w, extra) { var c = el('div', 'pbl-col'); c.appendChild(actPic(w)); c.appendChild(el('div', 'pbl-word', esc(w))); if (extra) c.appendChild(extra); return c; }
  function blockWords(api) { return (api.block.words || []).filter(function (w) { var o = PB.W(w); return o && o.act; }); }
  /* tuần ôn: R1 ôn U1–U6, R2 ôn U7–U12 (unit không có từ riêng thì lấy từ của các unit trong dải) */
  var RANGE = { R1: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6'], R2: ['U7', 'U8', 'U9', 'U10', 'U11', 'U12'] }, _rv = null;
  function rangeUnits() { return RANGE[U().unit] || null; }
  function reviewWords() {
    if (_rv) return _rv; var r = rangeUnits(); if (!r) return []; var wt = COM().wt || {};
    _rv = PB.shuffle(Object.keys(wt).filter(function (w) { return r.indexOf(wt[w].unit) >= 0 && wt[w].act; })); return _rv;
  }
  function unitWords() { var a = (U().words || []).map(function (x) { return x.w; }).filter(function (w) { var o = PB.W(w); return o && o.act; }); return a.length ? a : reviewWords(); }
  function poolWords(api, n) { n = n || 6; var a = blockWords(api); if (a.length >= 3) return a; var b = unitWords(); return a.length ? a.concat(b.filter(function (x) { return a.indexOf(x) < 0; })).slice(0, n) : b.slice(0, n); }
  function guard(api, ok, msg) { if (ok) return true; api.stage.innerHTML = ''; api.stage.appendChild(el('div', 'pbl-vn', esc(msg || 'Khối này chưa có nội dung ở tuần này.'))); api.bar([{ label: 'Xong', icon: '✔', fn: api.close, cls: 'primary', role: 'next' }]); return false; }
  function voiceSay(w, mode) {
    stopAll(); var o = PB.W(w);
    if (mode === 'robot' || !o || !o.snd) return PB.speakTTS(w, { pitch: mode === 'robot' ? 0.2 : 1.1, rate: mode === 'robot' ? 0.6 : 0.85 });
    return new Promise(function (res) {
      try {
        var a = new Audio(PB.mediaUrl(o.snd)); PB.setCurAudio(a);
        if (mode === 'whisper') a.volume = 0.25; if (mode === 'giant') { a.playbackRate = 0.62; try { a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false; } catch (e) { /* bỏ qua */ } }
        a.onended = res; a.onerror = res; setTimeout(res, 5000); a.play().catch(res);
      } catch (e) { res(); }
    });
  }

  /* ---- nghi thức: Hi! và 5 lệnh lớp (tranh + chữ) ---- */
  KINDS.hello = function (api) {
    var S = [['Hi!', 'hi', 'Chào lớp'], ['Look!', 'look', 'Nhìn'], ['Listen!', 'listen', 'Nghe'], ['Clap!', 'clap', 'Vỗ tay'], ['Sing!', 'sing', 'Hát'], ['Dance!', 'dance', 'Nhảy']];
    var i = 0;
    function draw() {
      var s = S[i]; api.stage.innerHTML = '';
      var c = el('div', 'pbl-big'); c.append(actPic(s[1]), el('div', 'pbl-word', esc(s[0])), el('div', 'pbl-vn', s[2])); api.stage.append(c, dots(S.length, i));
      api.cue(i === 0 ? 'Cô chào “Hi!”, con đáp “Hi!”.' : 'Cô nói lệnh và làm mẫu, cả lớp làm theo (con không cần nói).');
      api.bar(nav(api, i, S.length, 'Lệnh tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [{ label: 'Nghe', icon: '🔊', fn: function () { say(s[0]); } }]));
      say(s[0]);
    }
    draw();
  };

  /* ---- bài hát YouTube (slot trống đến khi chị điền videoId) ---- */
  KINDS.song = function (api) {
    var bl = api.sess.blocks, end = bl.indexOf(api.block) >= bl.length - 3, sl = U().songLop || {}, old = U().song || {}, vid = (end ? sl.end : sl.start) || old.videoId;
    api.stage.innerHTML = '';
    if (vid) {
      var f = el('iframe', 'pbl-yt'); f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(vid) + '?rel=0&playsinline=1&modestbranding=1'; f.title = end ? 'Bài hát cuối buổi' : 'Bài hát mở đầu';
      f.allow = 'autoplay; encrypted-media; fullscreen'; api.stage.appendChild(f);
      var bar = el('div', 'pbl-ytbar'); api.stage.appendChild(bar);
      if (sl.titles && sl.titles[end ? 1 : 0]) bar.appendChild(el('span', 'pbl-ytcap', '🎵 ' + esc(sl.titles[end ? 1 : 0])));
      var a = el('a', 'pbl-ytlink', '↗ Không xem được? Mở trên YouTube'); a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(vid); a.target = '_blank'; a.rel = 'noopener'; bar.appendChild(a);
    } else {
      var b = el('div', 'pbl-slot'); b.append(el('div', 'pbl-emo', end ? '🎶' : '🎵'), el('b', null, end ? 'Hát cuối buổi' : 'Hát mở đầu'), el('span', null, 'Chưa chọn bài (slot trống)')); api.stage.appendChild(b);
    }
    api.cue((end ? 'Cả lớp hát bài kết buổi, chậm và êm. ' : 'Cả lớp đứng lên hát và làm động tác để khởi động. ') + (vid ? '' : 'Khi chị chốt bài, điền videoId vào dữ liệu thì video hiện ở đây.'));
    api.bar([{ label: 'Xong bài hát', icon: '✔', fn: api.close, role: 'next', cls: 'primary' }]);
  };

  /* ---- hộp ôn xoay vòng: thẻ từ + thẻ câu hỏi đáp ---- */
  KINDS.oxv = function (api) {
    var b = api.block, deck = [], i = 0;
    function build() {
      deck = (b.words || []).filter(function (w) { return PB.W(w).act; }).map(function (w) { return { t: 'w', w: w }; });
      Object.keys(b.items || {}).forEach(function (code) {
        var T = COM().qaT[code]; if (!T) return;
        pickN(T.pool.filter(function (p) { return PB.W(p).act; }), b.items[code]).forEach(function (w) { deck.push({ t: 'q', w: w, q: sub(T.q, w), a: sub(T.a, w), code: code }); });
      });
      deck = PB.shuffle(deck); i = 0;
    }
    function draw() {
      var c = deck[i]; api.stage.innerHTML = '';
      var card = el('div', 'pbl-card'); card.appendChild(actPic(c.w));
      if (c.t === 'w') { card.append(el('div', 'pbl-word', esc(c.w)), el('div', 'pbl-vn', 'Thẻ từ: con nói từ này')); api.cue('Giơ thẻ, cả lớp hoặc một con nói “' + esc(c.w) + '”.'); }
      else { card.append(c.q ? el('div', 'pbl-q', esc(c.q)) : el('div', 'pbl-word', esc(c.w)), el('div', 'pbl-sample', 'Con đáp: ' + esc(c.a))); api.cue('Thẻ câu hỏi: cô hỏi, một con đáp, cả lớp lặp lại. Câu đáp xám là câu mẫu.'); }
      api.stage.append(card, dots(deck.length, i));
      api.bar(nav(api, i, deck.length, 'Rút thẻ tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [
        { label: 'Nghe', icon: '🔊', fn: function () { if (c.t === 'w') sayW(c.w); else runSeq(api, [pl(c.q || c.w), pl(c.a)], 350); } },
        { label: 'Trộn lại', icon: '🔀', fn: function () { build(); draw(); } }]));
      if (c.t === 'w') sayW(c.w);
    }
    build(); if (!guard(api, deck.length)) return; draw();
  };

  /* ---- từ lõi bằng đồ vật thật ---- */
  KINDS.real = function (api) {
    var ws = blockWords(api), n = ws.length + 1, i = 0;
    if (!guard(api, ws.length)) return;
    function draw() {
      api.stage.innerHTML = '';
      if (i < ws.length) {
        var w = ws[i], s = sent(w), row = el('div', 'pbl-split'), right = el('div', 'pbl-col');
        right.append(el('div', 'pbl-word', esc(w)), el('div', 'pbl-sample', (s.q ? esc(s.q) + '  →  ' : '') + esc(s.a)));
        row.append(wordColFree(w), right); api.stage.append(row, dots(n, i));
        api.cue('Cô giơ đồ vật thật (hoặc thẻ tranh) của <b>' + esc(w) + '</b>, nói chậm một lần, hỏi theo mẫu, cả lớp đáp, rồi gọi từng con.');
        api.bar(nav(api, i, n, 'Từ tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [
          { label: 'Nghe từ', icon: '🔊', fn: function () { sayW(w); } },
          { label: 'Hỏi và đáp', icon: '💬', fn: function () { runSeq(api, [pl(s.q || w), pl(s.a)], 300); } }]));
        sayW(w);
      } else {
        var g = el('div', 'pbl-grid4' + (ws.length > 9 ? ' many xl' : ws.length > 4 ? ' many' : ''));
        ws.forEach(function (w) { var t = el('button', 'pbl-tile'); t.type = 'button'; t.append(actPic(w), el('b', null, esc(w))); t.onclick = function () { sayW(w); }; g.appendChild(t); });
        api.stage.append(g, dots(n, i));
        api.cue('Ôn cả nhóm từ: cô chỉ vào một hình, cả lớp nói. Bấm hình để nghe lại.');
        api.bar(nav(api, i, n, '', null, function () { i--; draw(); }, [{ label: 'Nghe cả nhóm', icon: '🔊', fn: function () { runSeq(api, ws.map(pw), 250); } }]));
      }
    }
    function wordColFree(w) { var c = el('div', 'pbl-col'); c.appendChild(actPic(w)); return c; }
    draw();
  };

  /* ---- Cô Hươu nói (TPR): loại 4 ---- */
  KINDS.tpr = function (api) {
    var ws = blockWords(api), deck = [], i = 0;
    if (!guard(api, ws.length)) return;
    function build() {
      var a = PB.shuffle(ws).concat(PB.shuffle(ws)).slice(0, 8); deck = a.map(function (w) { return { w: w, say: true }; });
      PB.shuffle([2, 3, 4, 5, 6, 7].filter(function (k) { return k < deck.length; })).slice(0, 2).forEach(function (k) { deck[k].say = false; }); i = 0;
    }
    function draw() {
      var c = deck[i], tp = tprOf(c.w); api.stage.innerHTML = '';
      var row = el('div', 'pbl-split'), l = el('div', 'pbl-col'), r = el('div', 'pbl-col');
      l.appendChild(actPic(c.w)); r.append(el('div', 'pbl-word', esc(c.w)), el('div', 'pbl-giraffe', '🦒'));
      row.append(l, r); api.stage.append(row, dots(deck.length, i));
      api.cue((c.say ? 'Cô nói: <b>“Cô Hươu nói: ' + esc(c.w) + '!”</b> → cả lớp làm động tác và nói từ.' : 'Cô nói: <b>“' + esc(c.w) + '!”</b> (không có “Cô Hươu nói”) → <b>không làm</b>; ai làm thì làm trọng tài, không loại ai.') +
        '<br><span class="pbl-act-vi">Động tác (cô làm mẫu): ' + esc(tp.act || '—') + (tp.warn ? ' · Dễ nhầm: ' + esc(tp.warn) : '') + '</span><br><span class="pbl-safe">' + esc(LD().safe) + '</span>');
      api.bar(nav(api, i, deck.length, 'Lệnh tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [
        { label: 'Nghe từ', icon: '🔊', fn: function () { sayW(c.w); } },
        { label: 'Trộn lại', icon: '🔀', fn: function () { build(); draw(); } }]));
    }
    build(); draw();
  };

  /* ---- Cái gì biến mất? loại 2 ---- */
  KINDS.vanish = function (api) {
    var ws = poolWords(api).slice(0, 4), st = 'show', hid = -1, last = -1, round = 1;
    if (!guard(api, ws.length >= 2)) return;
    function cards(skip) {
      var row = el('div', 'pbl-cards');
      ws.forEach(function (w, k) { var c = el('div', 'pbl-vc' + (k === skip ? ' gap' : '')); if (k !== skip) c.append(actPic(w), el('b', null, esc(w))); else c.appendChild(el('b', null, '?')); row.appendChild(c); });
      return row;
    }
    function draw() {
      api.stage.innerHTML = '';
      if (st === 'show') {
        api.stage.append(cards(-1), el('div', 'pbl-vn', 'Lượt ' + round + ': cả lớp nói tên các hình'));
        api.cue('Chỉ từng thẻ, cả lớp nói. Rồi bấm “Nhắm mắt”.');
        api.bar([{ label: 'Nghe các từ', icon: '🔊', fn: function () { runSeq(api, ws.map(pw), 200); } }, { label: 'Nhắm mắt', icon: '😴', fn: function () { st = 'eyes'; draw(); }, cls: 'primary', role: 'next' }]);
      } else if (st === 'eyes') {
        var e = el('div', 'pbl-big'); e.append(el('div', 'pbl-emo', '😴'), el('div', 'pbl-word', 'Nhắm mắt!')); api.stage.appendChild(e);
        api.cue('Cả lớp nhắm mắt (hoặc úp mặt). Cô giấu một thẻ thật rồi bấm “Giấu 1 thẻ”.');
        api.bar([{ label: 'Quay lại', icon: '◀', fn: function () { st = 'show'; draw(); }, role: 'prev' }, { label: 'Giấu 1 thẻ', icon: '🙈', cls: 'primary', role: 'next', fn: function () { do { hid = Math.floor(Math.random() * ws.length); } while (hid === last && ws.length > 1); last = hid; st = 'gap'; draw(); } }]);
      } else if (st === 'gap') {
        api.stage.append(cards(hid), el('div', 'pbl-vn', 'Mở mắt! Cái gì biến mất?'));
        api.cue('Cả lớp đoán, nói tên hình. Đoán sai không sao, cả lớp nói lại từ đúng.');
        api.bar([{ label: 'Hiện đáp án', icon: '👀', fn: function () { st = 'reveal'; draw(); }, cls: 'primary', role: 'next' }]);
      } else {
        api.stage.append(cards(-1), el('div', 'pbl-vn', ws[hid] + '!'));
        api.stage.querySelectorAll('.pbl-vc')[hid].classList.add('pop'); PB.confetti(api.stage); PB.sfx.ok(); sayW(ws[hid]);
        api.cue('Cả lớp nói lại: ' + esc(ws[hid]) + '.');
        api.bar([{ label: 'Nghe', icon: '🔊', fn: function () { sayW(ws[hid]); } }, { label: 'Lượt mới', icon: '🔁', fn: function () { round++; st = 'show'; draw(); }, cls: 'primary', role: 'next' }]);
      }
    }
    draw();
  };

  /* ---- Ba cánh cửa: loại 1. Cô nói từ, lớp chỉ cửa, cô mở cửa ---- */
  KINDS.doors = function (api) {
    var ws = poolWords(api), round = 0, target, doors, opened;
    if (!guard(api, ws.length >= 3)) return;
    var order = PB.shuffle(ws);
    function deal() { target = order[round % order.length]; var oth = (PB.pickOthers ? PB.pickOthers(target, ws, 2).map(function (x) { return x.w; }) : []); if (oth.length < 2) oth = PB.shuffle(ws.filter(function (x) { return x !== target; })).slice(0, 2); doors = PB.shuffle([target].concat(oth)); opened = [false, false, false]; }
    function draw(found) {
      api.stage.innerHTML = ''; var row = el('div', 'pbgl-doors');
      doors.forEach(function (w, k) {
        var d = el('button', 'pbgl-door' + (opened[k] ? ' open' : '')); d.type = 'button'; d.setAttribute('aria-label', 'Cánh cửa ' + (k + 1));
        if (opened[k]) d.append(actPic(w), el('b', null, esc(w))); else d.append(el('span', 'no', String(k + 1)), el('i', 'knob'));
        d.onclick = function () { if (opened[k] || found) return; opened[k] = true; var hit = doors[k] === target; if (hit) { PB.confetti(api.stage); PB.sfx.ok(); } else PB.sfx.pop(); draw(hit); sayW(doors[k]); };
        row.appendChild(d);
      });
      api.stage.append(row, el('div', 'pbl-vn', found ? esc(target) + '!' : 'Cô nói một từ; cả lớp chỉ cánh cửa đoán'), dots(Math.max(order.length, 1), round % order.length));
      api.cue(found ? 'Đúng rồi! Cả lớp nói lại: <b>' + esc(target) + '</b>.' : 'Bấm “Nói từ” (máy đọc từ), cả lớp chỉ cửa mình đoán, rồi cô bấm một cửa để mở. Mở nhầm thì xem hình, cả lớp nói tên hình đó và đoán tiếp.');
      api.bar([{ label: 'Nói từ', icon: '🔊', fn: function () { sayW(target); } }, { label: 'Mở hết', icon: '🚪', fn: function () { opened = [true, true, true]; draw(true); } },
        { label: 'Lượt mới', icon: '🔁', fn: function () { round++; deal(); draw(); }, cls: 'primary', role: 'next' }]);
    }
    deal(); draw(); sayW(target);
  };

  /* ---- Vòng quay đồng thanh: loại 3. Vòng quay chỉ chọn từ, cả lớp nói bằng giọng bình thường (chị bỏ ba giọng đặc biệt 13/12) ---- */
  KINDS.wheel = function (api) {
    var ws = poolWords(api), order = PB.shuffle(ws), i = 0, ang = 0, shown = false, ICO = ['⭐', '🎈', '🌟'];
    if (!guard(api, ws.length)) return;
    function draw() {
      var w = order[i % order.length]; api.stage.innerHTML = '';
      var row = el('div', 'pbl-split'), col = el('div', 'pbl-col'), wheel = el('div', 'pbgl-wheel'); wheel.style.transform = 'rotate(' + ang + 'deg)';
      ICO.forEach(function (v, k) { wheel.appendChild(el('span', 'sec s' + k, '<b>' + v + '</b>')); });
      var wr = el('div', 'pbgl-wrap'); wr.append(wheel, el('i', 'pbgl-pin'));
      if (shown) col.append(actPic(w), el('div', 'pbl-word', esc(w))); else col.append(el('div', 'pbl-emo', '❓'));
      row.append(col, wr);
      api.stage.append(row, el('div', 'pbl-vn big', shown ? 'Cả lớp nói thật to!' : 'Bấm “Quay” để hiện từ'), dots(order.length, i % order.length));
      api.cue(shown ? 'Cả lớp nói <b>“' + esc(w) + '”</b> thật to. Bấm “Nghe mẫu” để nghe máy nói mẫu.' : 'Bấm “Quay”: vòng quay hiện từ tiếp theo.');
      api.bar([{ label: 'Quay', icon: '🎡', cls: shown ? '' : 'primary', fn: function () { if (!shown) spin(w); } }, { label: 'Nghe mẫu', icon: '🔊', fn: function () { if (shown) sayW(w); } },
        { label: 'Từ tiếp', icon: '▶', fn: function () { i++; shown = false; draw(); }, cls: shown ? 'primary' : '', role: 'next' }]);
    }
    function spin(w) {
      ang += 1080 + Math.floor(Math.random() * 360); var el2 = api.stage.querySelector('.pbgl-wheel');
      if (el2) { el2.style.transition = PB.reduced() ? 'none' : 'transform 1.6s cubic-bezier(.2,.8,.2,1)'; el2.style.transform = 'rotate(' + ang + 'deg)'; }
      PB.sfx.pop(); setTimeout(function () { if (api.alive()) { shown = true; draw(); sayW(w); } }, PB.reduced() ? 50 : 1700);
    }
    draw();
  };

  /* ---- Cô kéo, lớp hô: loại 5. Kéo hình về khung có chữ ---- */
  KINDS.pull = function (api) {
    var ws = poolWords(api).slice(0, 4), order = PB.shuffle(ws.concat(ws)), i = 0, done = false;
    if (!guard(api, ws.length >= 2)) return;
    function draw() {
      api.stage.innerHTML = ''; done = false;
      if (i >= order.length) {
        var e = el('div', 'pbl-big'); e.append(el('div', 'pbl-emo', '🌟'), el('div', 'pbl-word', 'Giỏi quá!')); api.stage.appendChild(e); PB.confetti(api.stage);
        api.cue('Cả lớp vỗ tay. Chơi lại thì bấm “Chơi lại”.');
        api.bar([{ label: 'Chơi lại', icon: '🔁', fn: function () { order = PB.shuffle(ws.concat(ws)); i = 0; draw(); }, role: 'prev' }, { label: 'Xong', icon: '✔', fn: api.close, cls: 'primary', role: 'next' }]);
        return;
      }
      var w = order[i], area = el('div', 'pbl-pull'), obj = el('div', 'pbl-obj pbgl-obj'), jars = el('div', 'pbgl-slots');
      obj.setAttribute('aria-label', 'hình cần kéo'); obj.appendChild(actPic(w));
      ws.forEach(function (jw) { var j = el('button', 'pbgl-slot'); j.type = 'button'; j.dataset.w = jw; j.setAttribute('aria-label', 'khung ' + jw); j.textContent = jw; jars.appendChild(j); });
      area.append(obj, jars); api.stage.append(area, dots(order.length, i));
      api.cue('Hiện hình, cả lớp hô tên hình, rồi cô kéo hình về khung có đúng chữ (hoặc chạm vào khung). Kéo nhầm thì hình nảy về, cả lớp hô lại.');
      function drop(jw) {
        if (done) return;
        if (jw === w) {
          done = true; var jr = jars.querySelector('[data-w="' + jw + '"]').getBoundingClientRect(), orc = obj.getBoundingClientRect();
          obj.style.transition = 'transform .35s ease, opacity .35s ease'; obj.style.transform = 'translate(' + (jr.left + jr.width / 2 - orc.left - orc.width / 2) + 'px,' + (jr.top - orc.top - orc.height / 3) + 'px) scale(.4)'; obj.style.opacity = '0';
          PB.sfx.ok(); PB.confetti(api.stage); sayW(w); nextBtn();
        } else { obj.style.transition = 'transform .25s ease'; obj.style.transform = ''; obj.classList.remove('wob'); void obj.offsetWidth; obj.classList.add('wob'); PB.sfx.pop(); }
      }
      jars.addEventListener('click', function (e) { var j = e.target.closest('.pbgl-slot'); if (j) drop(j.dataset.w); });
      var sx = 0, sy = 0, drag = false;
      obj.addEventListener('pointerdown', function (e) { if (done) return; drag = true; sx = e.clientX; sy = e.clientY; try { obj.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } obj.style.transition = 'none'; });
      obj.addEventListener('pointermove', function (e) { if (!drag) return; obj.style.transform = 'translate(' + (e.clientX - sx) + 'px,' + (e.clientY - sy) + 'px)'; });
      function end() {
        if (!drag) return; drag = false; var rc = obj.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2, hit = null;
        [].forEach.call(jars.querySelectorAll('.pbgl-slot'), function (j) { var r = j.getBoundingClientRect(); if (cx > r.left && cx < r.right && cy > r.top - 20 && cy < r.bottom + 20) hit = j.dataset.w; });
        if (hit) drop(hit); else { obj.style.transition = 'transform .25s ease'; obj.style.transform = ''; }
      }
      obj.addEventListener('pointerup', end); obj.addEventListener('pointercancel', end);
      function nextBtn() { api.bar([{ label: 'Nghe từ', icon: '🔊', fn: function () { sayW(w); } }, { label: i >= order.length - 1 ? 'Xong' : 'Lượt sau', icon: '▶', fn: function () { i++; draw(); }, cls: 'primary', role: 'next' }]); }
      nextBtn(); sayW(w);
    }
    draw();
  };

  /* ---- Túi bí mật: loại 6. Hình lộ dần từng mảnh ---- */
  KINDS.bag = function (api) {
    var ws = poolWords(api), order = PB.shuffle(ws), i = 0, shown = 0, full = false;
    if (!guard(api, ws.length)) return;
    var ORDER = PB.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    function draw() {
      var w = order[i % order.length]; api.stage.innerHTML = '';
      var box = el('div', 'pbgl-bag'); box.appendChild(actPic(w)); var cov = el('div', 'pbgl-cover');
      for (var k = 0; k < 9; k++) { var t = el('i', ORDER.indexOf(k) < shown || full ? 'gone' : ''); cov.appendChild(t); }
      box.appendChild(cov);
      api.stage.append(box, el('div', 'pbl-vn big', full ? esc(w) + '!' : '🎒 Túi bí mật: đoán xem là gì'), dots(order.length, i % order.length));
      api.cue(full ? 'Cả lớp nói lại: <b>' + esc(w) + '</b>.' : 'Bấm “Mở thêm” để lộ dần hình, cả lớp đoán và nói. Đoán sai không sao; bấm “Hiện đáp án” khi cần.');
      api.bar([{ label: 'Mở thêm', icon: '👀', fn: function () { shown = Math.min(9, shown + 3); if (shown >= 9) full = true; draw(); }, disabled: full, role: 'prev' },
        { label: 'Hiện đáp án', icon: '✨', fn: function () { full = true; draw(); sayW(w); }, disabled: full },
        { label: 'Lượt mới', icon: '🔁', fn: function () { i++; shown = 0; full = false; draw(); }, cls: 'primary', role: 'next' }]);
    }
    draw();
  };

  /* ---- Sửa lỗi giúp Puppy: loại 10 ---- */
  KINDS.fix = function (api) {
    var ws = poolWords(api), order = PB.shuffle(ws), i = 0, shown = false;
    if (!guard(api, ws.length >= 2)) return;
    function item(w) {
      var s = sent(w), o = order.filter(function (x) { return x !== w; }), bad = o[(i + 1) % Math.max(o.length, 1)] || w, sb = sent(bad);
      var wrong = (sb.a && sb.a !== s.a) ? sb.a : bad + '!'; return { q: s.q, right: s.a, wrong: wrong };
    }
    function draw() {
      var w = order[i % order.length], it = item(w); api.stage.innerHTML = '';
      var row = el('div', 'pbl-split'), l = el('div', 'pbl-col'), r = el('div', 'pbl-col text');
      l.appendChild(actPic(w)); if (it.q) r.appendChild(el('div', 'pbl-ln sample', esc(it.q)));
      r.appendChild(el('div', 'pbl-ln', '🐶 ' + esc(it.wrong))); if (shown) r.appendChild(el('div', 'pbl-ln now', '✔ ' + esc(it.right)));
      row.append(l, r); api.stage.append(row, dots(order.length, i % order.length));
      api.cue(shown ? 'Cả lớp nói câu đúng cùng cô: <b>' + esc(it.right) + '</b>' : 'Bấm cho Puppy nói (nói sai). Cả lớp: “No!” rồi sửa lại cho Puppy.');
      api.bar([{ label: 'Puppy nói', icon: '🐶', fn: function () { stopAll(); PB.speakTTS(it.wrong, { pitch: 1.7, rate: 0.9 }); } },
        { label: 'Nghe đúng', icon: '✔', fn: function () { shown = true; draw(); say(it.right); }, cls: shown ? '' : 'primary' },
        { label: 'Lượt mới', icon: '🔁', fn: function () { i++; shown = false; draw(); }, cls: shown ? 'primary' : '', role: 'next' }]);
      if (!shown) PB.speakTTS(it.wrong, { pitch: 1.7, rate: 0.9 });
    }
    draw();
  };

  /* ---- big book: cô hỏi / con kể ---- */
  function lineHtml(l) { var who = { bong: 'Bông', leo: 'Leo', huou: 'Cô Hươu', anna: 'Anna', vu: 'Vũ', all: 'Cả lớp', puppy: 'Puppy', me2: 'Mẹ', ong: 'Ông', ba: 'Bà', ke: '📖' }[l.who] || ''; return '<span class="who ' + l.who + '">' + esc(who) + '</span> ' + esc(l.text); }
  KINDS.bb = function (api) {
    var BBd = U().bigbook || {}, pages = BBd.pages || [], mode = api.block.bm;
    if (!pages.length && api.block.half) pages = BBd[api.block.half] || [];
    if (!guard(api, pages.length, 'Tuần này chưa có big book.')) return;
    if (mode === 'ask') {
      var steps = []; pages.forEach(function (p, k) { steps.push({ k: k, a: false }); steps.push({ k: k, a: true }); });
      var i = 0;
      var draw = function () {
        var s = steps[i], p = pages[s.k], qs = p.lines.slice(0, 1), as = p.lines.slice(1);
        api.stage.innerHTML = '';
        var wrap = el('div', 'pbl-bbwrap'), im = el('img', 'pbl-bbimg'); im.src = PB.mediaUrl(p.img); im.alt = 'Trang ' + (s.k + 1) + ' của big book';
        var tx = el('div', 'pbl-bbtext');
        qs.forEach(function (l) { tx.appendChild(el('div', 'pbl-ln', lineHtml(l))); });
        as.forEach(function (l) { tx.appendChild(el('div', 'pbl-ln' + (s.a ? '' : ' hid'), s.a ? lineHtml(l) : '<span class="who ' + l.who + '">…</span> …')); });
        wrap.append(im, tx); api.stage.append(wrap, dots(pages.length, s.k));
        api.cue(s.a ? 'Cả lớp nghe đáp án và nói lại.' : 'Cô chỉ tranh và hỏi, chờ con đáp rồi bấm hiện đáp án. Trang ' + (s.k + 1) + '/' + pages.length + '.');
        api.bar(nav(api, i, steps.length, s.a ? 'Trang sau' : 'Hiện đáp án', function () { i++; draw(); }, function () { i--; draw(); }, [{ label: 'Nghe lại', icon: '🔊', fn: function () { playLines(s.a ? as : qs); } }]));
        playLines(s.a ? as : qs);
      };
      var playLines = function (ls) { return runSeq(api, ls.map(pln), 200); };
      draw();
    } else {
      var seen = {};
      var playAll = function (p) { return runSeq(api, p.lines.map(pln), 250); };
      var grid = function () {
        api.stage.innerHTML = ''; var g = el('div', 'pbl-grid8');
        pages.forEach(function (p, k) { var t = el('button', 'pbl-thumb' + (seen[k] ? ' seen' : '')); t.type = 'button'; t.setAttribute('aria-label', 'Trang ' + (k + 1)); var im = el('img'); im.src = PB.mediaUrl(p.img); im.alt = ''; t.append(im, el('b', null, String(k + 1))); if (pages[k].from) t.title = pages[k].from + ' · trang ' + pages[k].n; t.onclick = function () { open(k); }; g.appendChild(t); });
        if (pages.length > 8) g.className += ' many'; api.stage.append(g);
        api.cue('Mỗi con chọn một trang và kể. Lớp đông hơn ' + pages.length + ' bạn: hai bạn một trang. Trang đã kể được đánh dấu mờ.');
        api.bar([{ label: 'Gọi một số', icon: '🎲', fn: function () { var left = pages.map(function (_, k) { return k; }).filter(function (k) { return !seen[k]; }); if (!left.length) { seen = {}; grid(); return; } open(PB.shuffle(left)[0]); }, cls: 'primary', role: 'next' }]);
      };
      var open = function (k) {
        seen[k] = true; var p = pages[k]; api.stage.innerHTML = '';
        var wrap = el('div', 'pbl-bbwrap'), im = el('img', 'pbl-bbimg'); im.src = PB.mediaUrl(p.img); im.alt = 'Trang ' + (k + 1);
        var tx = el('div', 'pbl-bbtext'); tx.appendChild(el('div', 'pbl-pageno', p.from ? p.from + ' · trang ' + p.n : 'Trang ' + (k + 1)));
        p.lines.forEach(function (l) { tx.appendChild(el('div', 'pbl-ln sample', lineHtml(l))); });
        wrap.append(im, tx); api.stage.appendChild(wrap);
        api.cue('Con kể trang này trước; xong cô bấm nghe để cả lớp so với giọng mẫu. Chữ xám là câu mẫu.');
        api.bar([{ label: pages.length + ' trang', icon: '▦', fn: grid, role: 'prev' }, { label: 'Nghe mẫu', icon: '🔊', fn: function () { playAll(p); } },
          { label: k < pages.length - 1 ? 'Trang sau' : 'Xong', icon: '▶', fn: k < pages.length - 1 ? function () { open(k + 1); } : grid, role: 'next', cls: 'primary' }]);
      };
      grid();
    }
  };

  /* ---- truyện khung: kể từng câu, đọc chung, rồi reader ---- */
  KINDS.story = function (api) {
    var ls = ((U().story || {}).lines) || [], RD = ((U().reader || {}).frames) || [], mode = api.block.sm, i = 0, rp = 0, PER = 8;
    if (!guard(api, ls.length || RD.length, 'Tuần này chưa có truyện khung.')) return;
    function pic(l) { if (l && l.tr) { if (!l.tr.r) return el('div'); var tr = el('img', 'pbl-bbimg'); tr.src = PB.mediaUrl(l.tr.r); tr.alt = ''; return tr; }   /* tranh soát tay, khớp câu (data/vai.js) */
      return l && l.pic && PB.W(l.pic).act ? actPic(l.pic) : el('div'); }
    function draw() {
      api.stage.innerHTML = '';
      if (mode === 'tell') {
        var l = ls[i], row = el('div', 'pbl-split stack'), a = el('div', 'pbl-col'), b = el('div', 'pbl-col text');
        a.appendChild(pic(l)); b.appendChild(el('div', 'pbl-ln now', lineHtml(l))); row.append(a, b); api.stage.append(row, dots(ls.length, i));
        api.cue('Cô kể từng câu, chỉ vào hình. Cả lớp nói lại từng câu. Câu ' + (i + 1) + '/' + ls.length + '.');
        api.bar(nav(api, i, ls.length, 'Câu tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [{ label: 'Nghe lại', icon: '🔊', fn: function () { PB.playLine(l); } }]));
        PB.playLine(l);
      } else {
        var np = Math.ceil(ls.length / PER), seg = ls.slice(rp * PER, rp * PER + PER);
        var box = el('div', 'pbl-col text' + (seg.length > 5 ? ' compact' : '')), lines = seg.map(function (x) { var d = el('div', 'pbl-ln', lineHtml(x)); box.appendChild(d); return d; });
        api.stage.append(box); if (np > 1) api.stage.appendChild(dots(np, rp));
        api.cue('Cả lớp đọc chung: cô bấm nghe, cả lớp đọc theo.' + (np > 1 ? ' Đoạn ' + (rp + 1) + '/' + np + '.' : '') + (RD.length && rp >= np - 1 ? ' Cuối buổi: <b>đọc reader «' + esc((U().reader || {}).title || '') + '»</b> cùng lớp rồi phát sách.' : ''));
        var last = rp >= np - 1, btns = [];
        if (rp > 0) btns.push({ label: 'Đoạn trước', icon: '◀', fn: function () { rp--; draw(); }, role: 'prev' });
        btns.push({ label: 'Nghe ' + (np > 1 ? 'đoạn này' : 'cả truyện'), icon: '🔊', fn: function () { runSeq(api, seg.map(function (x, k) { return async function () { lines[k].classList.add('now'); await PB.playLine(x); lines[k].classList.remove('now'); }; }), 250); } });
        btns.push({ label: !last ? 'Đoạn sau' : RD.length ? 'Đọc reader' : 'Xong', icon: '▶', cls: 'primary', role: 'next', fn: function () { if (!last) { rp++; draw(); } else if (RD.length) reader(0); else api.close(); } });
        api.bar(btns);
      }
    }
    function reader(k) {
      api.stage.innerHTML = '';
      if (k >= RD.length) {
        var b = el('div', 'pbl-big'); b.append(el('div', 'pbl-emo', '📖'), el('div', 'pbl-word', esc((U().reader || {}).title || 'Reader')), el('div', 'pbl-vn', 'Phát reader · quét mã QR để nghe ở nhà (mã QR in trên sách)'));
        api.stage.appendChild(b); api.cue('Phát mỗi con một quyển. Dặn ba mẹ: nghe 3 lần, mỗi lần cách 1–2 ngày.');
        api.bar([{ label: 'Quay lại', icon: '◀', fn: function () { reader(RD.length - 1); }, role: 'prev' }, { label: 'Xong', icon: '✔', fn: api.close, cls: 'primary', role: 'next' }]); return;
      }
      var f = RD[k], wrap = el('div', 'pbl-bbwrap'), im = el('img', 'pbl-bbimg'); im.src = PB.mediaUrl(f.img); im.alt = 'Khung ' + (k + 1) + ' của reader';
      var tx = el('div', 'pbl-bbtext'); tx.appendChild(el('div', 'pbl-pageno', 'Khung ' + (k + 1) + '/' + RD.length));
      var ln = el('div', 'pbl-ln', f.text.split(/\s+/).map(function (w) { return '<span class="rw">' + esc(w) + '</span>'; }).join(' ')); tx.appendChild(ln);
      wrap.append(im, tx); api.stage.append(wrap, dots(RD.length, k));
      api.cue('Đọc chung: cô chỉ từng chữ khi nghe giọng mẫu, cả lớp đọc theo; rồi một đôi bạn chỉ chữ cho nhau. Chữ sáng theo giọng.');
      var go = function () { runSeq(api, [async function () { var w = ln.querySelectorAll('.rw'); await PB.playLine({ text: f.text, clip: f.clip, parts: f.parts }, function (fr) { var n = fr >= 1 ? 0 : Math.floor(fr * w.length) + 1; [].forEach.call(w, function (x, q) { x.classList.toggle('lit', q < n); }); }); }], 100); };
      api.bar([{ label: 'Quay lại', icon: '◀', fn: function () { if (k > 0) reader(k - 1); else draw(); }, role: 'prev' }, { label: 'Nghe và chỉ chữ', icon: '🔊', fn: go },
        { label: k >= RD.length - 1 ? 'Phát reader' : 'Khung sau', icon: '▶', fn: function () { reader(k + 1); }, cls: 'primary', role: 'next' }]);
      go();
    }
    if (!ls.length && RD.length) { reader(0); return; }
    draw();
  };

  /* ---- đóng vai theo cặp ---- */
  KINDS.pair = function (api) {
    var b = api.block, ws = poolWords(api).slice(0, 6), items = [], i = 0, flip = false;
    if (rangeUnits() && Object.keys(b.items || {}).length) {
      Object.keys(b.items).forEach(function (code) { var T = COM().qaT[code]; if (!T) return; pickN(T.pool.filter(function (p) { return PB.W(p) && PB.W(p).act; }), 1).forEach(function (w) { items.push({ w: w, q: sub(T.q, w) || (w + '?'), a: sub(T.a, w) }); }); });
      items = PB.shuffle(items).slice(0, 10);
    } else ws.forEach(function (w) { var s = sent(w); items.push({ w: w, q: s.q || w + '?', a: s.a }); });
    if (!guard(api, items.length)) return;
    var n = items.length;
    function draw() {
      api.stage.innerHTML = '';
      var it = items[i], row = el('div', 'pbl-pairrow'), A = el('div', 'pbl-who', '<b>' + (flip ? 'B' : 'A') + '</b>🙋'), Bx = el('div', 'pbl-who', '<b>' + (flip ? 'A' : 'B') + '</b>🙋'), mid = el('div', 'pbl-mid');
      mid.append(actPic(it.w), el('div', 'pbl-word', esc(it.w)));
      A.appendChild(el('div', 'pbl-bubble', esc(it.q))); Bx.appendChild(el('div', 'pbl-bubble sample', esc(it.a)));
      row.append(A, mid, Bx); api.stage.append(row, dots(n, i));
      api.cue('Cô làm mẫu hai vai. Mỗi cặp: bạn bên trái hỏi, bạn bên phải đáp. Câu xám là câu mẫu.');
      var extra = [{ label: 'Nghe mẫu', icon: '🔊', fn: function () { runSeq(api, [pl(it.q), pl(it.a)], 300); } }];
      if (b.swap) extra.push({ label: 'Đổi vai', icon: '🔁', fn: function () { flip = !flip; draw(); } });
      api.bar(nav(api, i, n, 'Hình tiếp', function () { i++; draw(); }, function () { i--; draw(); }, extra));
    }
    draw();
  };

  /* ---- ôn chữ: sáu chữ của sáu unit, mỗi chữ chọn hình bắt đầu bằng âm đó ---- */
  function soundReview(api) {
    var r = RANGE[U().unit], wt = COM().wt || {}, S = COM().sound || {}, i = 0;
    var ls = r.map(function (x) { return { u: x, L: S[x] }; }).filter(function (o) { return o.L; });
    if (!guard(api, ls.length, 'Chưa có chữ để ôn.')) return;
    var all = Object.keys(wt).filter(function (w) { return r.indexOf(wt[w].unit) >= 0 && wt[w].act; });
    function draw() {
      var o = ls[i], L = o.L, mine = all.filter(function (w) { return w.charAt(0) === L; }),
          own = mine.filter(function (w) { return wt[w].unit === o.u; }), good = PB.shuffle(own.length ? own : mine)[0];
      api.stage.innerHTML = '';
      var lc = el('div', 'pbl-lettercards'); [L.toUpperCase(), L].forEach(function (ch) { lc.appendChild(el('div', 'pbl-letter sm', ch)); });
      api.stage.appendChild(lc);
      if (good) {
        var opts = PB.shuffle([good].concat(PB.shuffle(all.filter(function (w) { return w.charAt(0) !== L; })).slice(0, 2))), g = el('div', 'pbl-grid4 snd');
        opts.forEach(function (w) { var t = el('button', 'pbl-tile'); t.type = 'button'; t.append(actPic(w), el('b', null, esc(w))); t.onclick = function () { t.classList.add('lit'); sayW(w); if (w === good) PB.confetti(api.stage); }; g.appendChild(t); });
        api.stage.appendChild(g);
        api.cue('Chữ ' + L.toUpperCase() + ' ' + L + ' (' + o.u + '): cô chỉ chữ, cả lớp nói /' + L + '/. Hỏi: “Hình nào bắt đầu bằng âm /' + L + '/?” rồi bấm hình để nghe và kiểm.');
      } else {
        api.stage.appendChild(el('div', 'pbl-sample', 'Chưa có từ lõi nào bắt đầu bằng /' + L + '/ (chờ chị chọn từ minh hoạ)'));
        api.cue('Chữ ' + L.toUpperCase() + ' ' + L + ' (' + o.u + '): cô chỉ chữ, cả lớp nói /' + L + '/ cùng hành động âm: ' + esc((COM().soundAct || {})[L] || '') + ' (đề xuất, chờ chị duyệt).');
      }
      api.stage.appendChild(dots(ls.length, i));
      api.bar(nav(api, i, ls.length, 'Chữ tiếp', function () { i++; draw(); }, function () { i--; draw(); }, good ? [{ label: 'Nghe ' + good, icon: '🔊', fn: function () { sayW(good); } }] : []));
    }
    draw();
  }

  /* ---- sân âm: chữ cái + từ có âm đó (hành động âm là đề xuất) ---- */
  KINDS.sound = function (api) {
    var u = U().unit, L = (COM().sound || {})[u], mode = api.block.sm || 'action', ws, i = 0, n = 3;
    if (!L && RANGE[u]) return soundReview(api);
    if (!guard(api, !!L, 'Tuần này chưa có sân âm.')) return;
    ws = Object.keys(COM().wt).filter(function (w) { var o = COM().wt[w]; return o.unit === u && w.charAt(0) === L && o.act; });
    if (!ws.length) ws = Object.keys(COM().wt).filter(function (w) { var o = COM().wt[w]; return w.charAt(0) === L && o.act; }).slice(0, 3);
    var hasPics = ws.length > 0; n = hasPics ? 3 : 2;
    var act = (COM().soundAct || {})[L] || '';
    function lettercards() { var c = el('div', 'pbl-lettercards'); [L.toUpperCase(), L].forEach(function (ch) { c.appendChild(el('div', 'pbl-letter', ch)); }); return c; }
    function draw() {
      api.stage.innerHTML = '';
      if (i === 0) {
        var big = el('div', 'pbl-big'); big.append(lettercards(), el('div', 'pbl-vn', 'Chữ ' + L.toUpperCase() + ' ' + L + ': âm /' + L + '/')); api.stage.appendChild(big);
        api.cue('Thẻ chữ ' + L.toUpperCase() + ' ' + L + ': cô chỉ chữ, cả lớp nói /' + L + '/.');
      } else if (i === 1 && hasPics && (mode === 'action' || mode === 'review')) {
        var row = el('div', 'pbl-split trio');
        ws.slice(0, 3).forEach(function (w) { var c = el('div', 'pbl-col'); c.appendChild(actPic(w)); var t = el('button', 'pbl-wordbtn', '<span class="pl">' + esc(w.charAt(0)) + '</span>' + esc(w.slice(1))); t.type = 'button'; t.onclick = function () { t.classList.add('lit'); sayW(w); }; c.appendChild(t); row.appendChild(c); });
        api.stage.appendChild(row); api.cue('Nói chậm từng từ, kéo dài âm đầu. Bấm từ để nghe và tô sáng chữ đầu.');
      } else if (i === 1 && hasPics) {
        var pool = PB.shuffle(unitWords().filter(function (w) { return w.charAt(0) !== L; })).slice(0, 2), good = PB.shuffle(ws)[0], opts = PB.shuffle([good].concat(pool)), g = el('div', 'pbl-grid4 snd');
        opts.forEach(function (w) { var t = el('button', 'pbl-tile'); t.type = 'button'; t.append(actPic(w), el('b', null, esc(w))); t.onclick = function () { t.classList.add('lit'); sayW(w); if (w === good) PB.confetti(api.stage); }; g.appendChild(t); });
        api.stage.appendChild(g); api.cue('Cô hỏi: “Hình nào bắt đầu bằng âm /' + L + '/?” Lớp chỉ, rồi bấm hình để nghe và kiểm.');
      } else {
        var big2 = el('div', 'pbl-big'); big2.append(el('div', 'pbl-emo', '✋'), el('div', 'pbl-word', '/' + L + '/'), el('div', 'pbl-vn', 'Hành động âm (đề xuất): ' + esc(act))); if (!hasPics) big2.appendChild(el('div', 'pbl-sample', 'Chưa có từ lõi nào bắt đầu bằng /' + L + '/ (chờ chị chọn từ minh hoạ)')); api.stage.appendChild(big2);
        api.cue('<b>Đề xuất, chờ chị duyệt.</b> Cô làm mẫu hành động, cả lớp làm cùng và nói /' + L + '/.');
      }
      api.stage.appendChild(dots(n, i));
      api.bar(nav(api, i, n, 'Tiếp', function () { i++; draw(); }, function () { i--; draw(); }, ws.slice(0, 2).map(function (w) { return { label: 'Nghe ' + w, icon: '🔊', fn: function () { sayW(w); } }; })));
    }
    draw();
  };

  /* ---- giới thiệu, kiểm tra, phỏng vấn (tuần ôn) ---- */
  KINDS.intro = function (api) {
    var ws = (api.block.words || []).filter(function (w) { return PB.W(w).act; });
    api.stage.innerHTML = '';
    var big = el('div', 'pbl-big'); big.append(el('div', 'pbl-emo', '👋'), el('div', 'pbl-vn big', esc(api.block.what)));
    api.stage.appendChild(big);
    if (ws.length) { var g = el('div', 'pbl-grid4'); ws.slice(0, 8).forEach(function (w) { var t = el('button', 'pbl-tile'); t.type = 'button'; t.append(actPic(w), el('b', null, esc(w))); t.onclick = function () { sayW(w); }; g.appendChild(t); }); api.stage.appendChild(g); }
    api.cue('Cô nói ngắn gọn mục tiêu của buổi ôn, rồi vào khối đầu.'); api.bar([{ label: 'Xong', icon: '✔', fn: api.close, cls: 'primary', role: 'next' }]);
  };
  KINDS.test = function (api) {
    var ws = poolWords(api, 8), i = 0; if (!guard(api, ws.length)) return;
    function draw() {
      var w = ws[i]; api.stage.innerHTML = ''; var c = el('div', 'pbl-card'); c.append(actPic(w), el('div', 'pbl-word hid', '?')); api.stage.append(c, dots(ws.length, i));
      api.cue('Chỉ hình, gọi một con nói tên hình. Ghi lại con nói đúng hay chưa; con chưa nói được thì bấm 🔁 “Gọi lại sau” ở cột bên.');
      api.bar(nav(api, i, ws.length, 'Hình tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [{ label: 'Hiện từ', icon: '👀', fn: function () { c.querySelector('.hid').textContent = w; c.querySelector('.hid').classList.remove('hid'); sayW(w); } }]));
    }
    draw();
  };
  KINDS.interview = function (api) {
    var b = api.block, qs = [];
    Object.keys(b.items || {}).forEach(function (code) { var T = COM().qaT[code]; if (!T) return; pickN(T.pool.filter(function (p) { return PB.W(p).act; }), b.items[code]).forEach(function (w) { qs.push({ w: w, q: sub(T.q, w), a: sub(T.a, w) }); }); });
    if (!qs.length) (b.words || []).forEach(function (w) { var s = sent(w); qs.push({ w: w, q: s.q || w, a: s.a }); });
    if (!guard(api, qs.length)) return; var i = 0;
    function draw() {
      var it = qs[i]; api.stage.innerHTML = ''; var c = el('div', 'pbl-card'); c.append(actPic(it.w), el('div', 'pbl-q', esc(it.q)), el('div', 'pbl-sample', 'Con đáp: ' + esc(it.a))); api.stage.append(c, dots(qs.length, i));
      api.cue('Gọi từng con, hỏi một câu, ghi lại kết quả vào phiếu. Con chưa trả lời được thì bấm 🔁 “Gọi lại sau”.');
      api.bar(nav(api, i, qs.length, 'Câu tiếp', function () { i++; draw(); }, function () { i--; draw(); }, [{ label: 'Nghe câu hỏi', icon: '🔊', fn: function () { runSeq(api, [pl(it.q || it.w), pl(it.a)], 300); } }]));
    }
    draw();
  };

  /* ---- kết buổi ---- */
  KINDS.close = function (api) {
    api.stage.innerHTML = '';
    var b = el('div', 'pbl-big'); b.append(actPic('bye-bye'), el('div', 'pbl-word', 'Bye-bye!'), el('div', 'pbl-vn', 'Vẫy tay tạm biệt từng bạn'));
    api.stage.appendChild(b); api.cue('Nhắc: gửi tin Zalo cho ba mẹ (nội dung ở nút 💬 Zalo trên thanh trên).');
    api.bar([{ label: 'Nghe', icon: '🔊', fn: function () { say('Bye-bye!'); } }, { label: 'Xong buổi', icon: '✔', fn: api.close, cls: 'primary', role: 'next' }]);
  };

  /* ---------- trang buổi lớp: khung bảng dạy của Little Seed / Seedling ----------
     thanh xanh ngọc (tên buổi, chọn buổi, đồng hồ, nút công cụ) · dải khối · màn chiếu 16:9 + thanh điều khiển tối · cột "Lời cô" bên phải.
     Chiếu toàn màn hình: nút 🖥️ (Esc để thoát). Không có nút nào bắt trẻ bấm. */
  var curApi = null;
  L.page = function (app, n) {
    if (curApi) { curApi.dispose(); curApi = null; }
    var sess = LD().sessions[String(n)]; app.innerHTML = '';
    document.body.classList.add('pbl-on');
    try { history.replaceState(null, '', '?u=' + U().unit + '&b=' + n); } catch (e) { /* khung xem trước không cho đổi địa chỉ */ }
    var root = el('div', 'pbl-app'); root.id = 'pbl-app';

    /* thanh trên */
    var tp = el('header', 'tp');
    tp.appendChild(el('div', 'brand', '<b>Pre B · Buổi ' + sess.n + '/30</b><small>' + esc(U().unit) + ' ' + esc(U().topic) + ' · ' + esc(U().vn) + '</small>'));
    var seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Chọn buổi');
    Object.keys(LD().sessions).forEach(function (k) {
      var b = el('button', 'sg' + (+k === n ? ' on' : ''), 'Buổi ' + esc(k) + '<small>' + esc(LD().sessions[k].tag) + '</small>'); b.type = 'button';
      if (+k === n) b.setAttribute('aria-current', 'page'); b.onclick = function () { if (+k !== n) L.page(app, +k); }; seg.appendChild(b);
    });
    tp.append(seg, el('span', 'sp'));
    function tbtn(icon, label, fn, cls) { var b = el('button', 'tbtn' + (cls ? ' ' + cls : ''), '<b aria-hidden="true">' + icon + '</b><span>' + esc(label) + '</span>'); b.type = 'button'; if (fn) b.onclick = fn; return b; }
    var clk = el('span', 'clock', '⏱ <b>0:00</b>');
    var bGo = tbtn('▶', 'Bắt đầu'), bRs = tbtn('↺', 'Về 0'), bFull = tbtn('🖥️', 'Chiếu'), bMats = tbtn('📦', 'Đồ dùng'), bHint = tbtn('🪜', 'Gợi ý'), bZalo = tbtn('💬', 'Zalo'), bNote = tbtn('📝', 'Ghi chú');
    tp.append(clk, bGo, bRs, bHint, bMats, bZalo, bNote, bFull);

    /* dải khối */
    var strip = el('nav', 'blocks'); strip.setAttribute('aria-label', 'Các khối của buổi');
    var allB = el('button', 'blk all', '<i>◎</i><span class="bn">Cả buổi</span><small>' + sess.total + ' phút</small>'); allB.type = 'button'; strip.appendChild(allB);
    var chips = sess.blocks.map(function (b, k) {
      var c = el('button', 'blk l' + topLevel(b), '<i>' + (k + 1) + '</i><span class="bn">' + esc(b.title) + '</span><small>' + b.min + ' phút</small>'); c.type = 'button';
      c.dataset.k = k; c.title = b.title + ' · ' + b.min + ' phút · ' + (b.roles || []).map(function (r) { return ROLE[r][1]; }).join(' › ');
      c.onclick = function () { select(k); }; strip.appendChild(c); return c;
    });
    allB.onclick = function () { showOverview(); };

    /* thân trang */
    var main = el('div', 'main'), col = el('div', 'stage-col'), box = el('div', 'stage-box'), slide = el('div', 'pbl-slide'), stage = el('div', 'pbl-stage');
    slide.appendChild(stage); box.appendChild(slide);
    var ctrl = el('div', 'ctrl'), bar = el('div', 'pbl-bar'); ctrl.appendChild(bar); col.append(box, ctrl);
    var note = el('aside', 'note'); note.setAttribute('aria-label', 'Lời cô');
    var noteH = el('div', 'note-h'), blockClock = el('span', 'pbl-clock', '⏱ 0:00'), rolebar = el('div', 'pbl-rolebar'), cue = el('div', 'pbl-cue'), detail = el('div', 'note-d');
    note.append(noteH, rolebar, cue, detail);
    var presX = el('button', 'pres-x', '✕ Thoát toàn màn hình'); presX.type = 'button'; presX.hidden = true;
    main.append(col, note, presX); root.append(tp, strip, main); app.appendChild(root);

    function exitFull() { if (root.classList.contains('pres')) { root.classList.remove('pres'); presX.hidden = true; document.body.classList.remove('pbl-lock'); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* bỏ qua */ } } }
    function enterFull() { root.classList.add('pres'); presX.hidden = false; document.body.classList.add('pbl-lock'); try { root.requestFullscreen && root.requestFullscreen().catch(function () { /* khung xem trước chặn */ }); } catch (e) { /* bỏ qua */ } }
    bFull.onclick = function () { root.classList.contains('pres') ? exitFull() : enterFull(); }; presX.onclick = exitFull;

    /* ngăn kéo trên màn chiếu (đồ dùng, Zalo, ghi chú, gợi ý) */
    function pagePanel(title, node) {
      var old = box.querySelector('.pbl-panel.pg'); if (old) old.remove();
      var panel = el('div', 'pbl-panel pg'), h = el('div', 'pbl-ph', '<b>' + esc(title) + '</b>'), x = btn('Đóng', '✕', function () { panel.remove(); }, 'ghost');
      h.appendChild(x); panel.append(h, node); box.appendChild(panel); x.focus({ preventScroll: true });
    }
    function hintNode() {
      var d = el('div', 'pbl-pbody'); d.innerHTML = '<ol class="pbl-hintlist">' + (LD().hint || []).map(function (h) { return '<li><b>' + esc(h[0]) + '.</b> ' + esc(h[1]) + '</li>'; }).join('') + '</ol>' +
        '<p class="pbl-fine">Câu nào con chưa nói được thì bấm 🔁 “Gọi lại sau” ở cột Lời cô, rồi gọi lại ở lượt sau với bậc cao hơn. Lời Cô Hươu: mỗi lần một thứ tiếng, thường 2 câu tiếng Anh : 1 câu tiếng Việt, không nói hai thứ tiếng cùng lúc.</p>'; return d;
    }
    bHint.onclick = function () { pagePanel('Thang gợi ý 5 bậc khi con chưa nói được', hintNode()); };
    var mats = []; sess.blocks.forEach(function (b) { (b.mats || []).forEach(function (m) { if (mats.indexOf(m) < 0) mats.push(m); }); });
    bMats.onclick = function () { var d = el('div', 'pbl-pbody'); d.innerHTML = '<ul>' + mats.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>'; pagePanel('Đồ dùng chuẩn bị cho cả buổi (' + mats.length + ')', d); };
    bNote.onclick = function () { var d = el('div', 'pbl-pbody'); d.innerHTML = '<ul>' + LD().notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; pagePanel('Ghi chú bản mẫu (chờ chị duyệt)', d); };
    bZalo.onclick = function () {
      var d = el('div', 'pbl-pbody'), pre = el('pre', 'pbl-zalotext'), note2 = el('span', 'pbl-copied', ''), cp = btn('Chép tin', '📋', null);
      pre.textContent = sess.zalo;
      cp.onclick = function () {
        function ok() { note2.textContent = 'Đã chép.'; setTimeout(function () { note2.textContent = ''; }, 2000); }
        function fall() { var r = document.createRange(); r.selectNodeContents(pre); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r); note2.textContent = 'Đã chọn sẵn, bấm Ctrl+C để chép.'; }
        try { navigator.clipboard.writeText(sess.zalo).then(ok, fall); } catch (e) { fall(); }
      };
      d.append(pre, cp, note2); pagePanel('Tin Zalo gửi ba mẹ', d);
    };

    /* đồng hồ cả buổi */
    var t = 0, run = null;
    function mark() { chips.forEach(function (c, k) { var b = sess.blocks[k], from = sess.blocks.slice(0, k).reduce(function (a, x) { return a + x.min * 60; }, 0); c.classList.toggle('now', (!!run || t > 0) && t >= from && t < from + b.min * 60); }); }
    function tick() { t++; clk.querySelector('b').textContent = mmss(t); mark(); }
    bGo.onclick = function () {
      if (run) { clearInterval(run); run = null; bGo.querySelector('span').textContent = 'Tiếp tục'; bGo.querySelector('b').textContent = '▶'; }
      else { run = setInterval(tick, 1000); bGo.querySelector('span').textContent = 'Tạm dừng'; bGo.querySelector('b').textContent = '⏸'; }
    };
    bRs.onclick = function () { t = 0; clk.querySelector('b').textContent = '0:00'; mark(); };

    /* cột Lời cô */
    var done = {};
    function markChips(k) { allB.classList.toggle('on', k < 0); chips.forEach(function (c, i) { c.classList.toggle('on', i === k); c.classList.toggle('done', !!done[i]); }); }
    function renderNote(b, k) {
      noteH.innerHTML = '<span class="kn">' + (k + 1) + '</span><div class="kt"><small>' + esc(KIND[b.kind] || '') + ' · ' + b.min + ' phút</small><b>' + esc(b.title) + '</b></div>';
      noteH.appendChild(blockClock);
      detail.innerHTML = '';
      detail.appendChild(el('p', 'pbl-what', esc(b.what)));
      if ((b.words || []).length) detail.appendChild(chipWords(b.words));
      var d = el('div', 'pbl-more');
      var inner = '<h3>Cô làm</h3><ul>' + b.co.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><h3>Con làm</h3><ul>' + b.con.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if ((b.mats || []).length) inner += '<h3>Đồ dùng</h3><ul>' + b.mats.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (b.tip) inner += '<p class="pbl-tip"><b>Lưu ý:</b> ' + esc(b.tip) + '</p>';
      d.innerHTML = inner; detail.appendChild(d);
    }
    var H = { ov: root, stage: stage, cue: cue, bar: bar, rolebar: rolebar, clock: blockClock, panelHost: box, exitFull: exitFull };

    function select(k) {
      if (curApi) { curApi.dispose(); curApi = null; }
      var old = box.querySelector('.pbl-panel'); if (old) old.remove();
      var b = sess.blocks[k]; markChips(k); renderNote(b, k);
      try { chips[k].scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* bỏ qua */ }
      curApi = openScreen(b, sess, function () {
        done[k] = true; curApi = null;
        if (k < sess.blocks.length - 1) select(k + 1); else showOverview();
      }, H);
      return curApi;
    }

    /* màn "Cả buổi": tên buổi, dải bậc vai theo số phút, nút vào khối 1 */
    function showOverview() {
      if (curApi) { curApi.dispose(); curApi = null; }
      var old = box.querySelector('.pbl-panel'); if (old) old.remove();
      markChips(-1);
      stage.innerHTML = ''; bar.innerHTML = ''; cue.innerHTML = ''; rolebar.innerHTML = '';
      var big = el('div', 'pbl-big');
      big.append(el('div', 'pbl-emo', '🎨'), el('div', 'pbl-word ov', 'Buổi ' + sess.n + '/30'),
        el('div', 'pbl-vn', esc(U().unit) + ' · ' + esc(U().vn) + ' · ' + esc(sess.after) + ' · ' + sess.total + ' phút · ' + sess.blocks.length + ' khối'));
      var sp = el('div', 'pbl-strip'), mins = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      sess.blocks.forEach(function (b, k) {
        var lv = topLevel(b); mins[lv] += b.min;
        var sg = el('button', 'pbl-seg l' + lv, '<span>' + (k + 1) + '</span>'); sg.type = 'button'; sg.style.flexGrow = b.min; sg.title = b.title + ' · ' + b.min + ' phút'; sg.onclick = function () { select(k); }; sp.appendChild(sg);
      });
      stage.append(big, sp);
      var leg = el('div', 'pbl-legend');
      Object.keys(ROLE).forEach(function (kk) { var rl = ROLE[kk]; leg.appendChild(el('span', 'pbl-role l' + rl[2], '<b aria-hidden="true">' + rl[0] + '</b>' + esc(rl[1]) + ' · ' + mins[rl[2]] + ' phút')); });
      rolebar.appendChild(leg);
      cue.innerHTML = '<b>Trọng tâm buổi:</b> ' + esc(sess.focus || '');
      bar.appendChild(btn('Bắt đầu khối 1', '▶', function () { select(0); }, 'primary'));
      noteH.innerHTML = '<span class="kn">◎</span><div class="kt"><small>Cả buổi · ' + sess.total + ' phút</small><b>Con nói và giữ quyền chủ động</b></div>';
      detail.innerHTML = '<p class="pbl-fine">Màu mỗi đoạn là bậc cao nhất mà khối đó cho con làm (1 cô mẫu … 5 con dẫn). Chạm một đoạn hoặc một khối ở dải phía trên để vào.</p>';
      var again = el('div', 'pbl-againbox'); again.hidden = !AGAIN.length;
      againHook = function () { again.hidden = !AGAIN.length; again.innerHTML = '<h3>🔁 Gọi lại sau (' + AGAIN.length + ')</h3><ul>' + AGAIN.map(function (a) { return '<li>' + esc(a.label) + ' <small>· ' + esc(a.block) + '</small></li>'; }).join('') + '</ul>'; };
      againHook(); detail.appendChild(again);
    }
    againHook = againHook || null;
    showOverview();
    L.openBlock = function (k) { return select(k); };
    L.overview = showOverview;
  };

  L.boot = async function () {
    var app = document.getElementById('app'); if (!app) return;
    var q = new URLSearchParams(location.search), u = (q.get('u') || 'U2').toUpperCase();
    try { await PB.loadUnitG(u); } catch (e) { app.textContent = 'Chưa tải được buổi lớp. Thử lại sau nhé.'; return; }
    PB.unit.lop = Object.assign({}, window.PBD.common.lop, PB.unit.lop);
    var keys = Object.keys(PB.unit.lop.sessions), b = q.get('b') || keys[0];
    if (!PB.unit.lop.sessions[b]) b = keys[0];
    document.title = 'Pre B lớp · ' + u + ' · buổi ' + b;
    L.page(app, +b);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', L.boot); else L.boot();
})();
