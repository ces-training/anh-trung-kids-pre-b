/* Pre B · web nhà · một ngày web đầy đủ (12 phút): thẻ từ, big book 4 lần, truyện khung, hỏi đáp, âm và chữ,
   trò chơi, ô bài hát YouTube (trống). Mỗi bước: biểu tượng + 1 từ, chữ tiếng Anh luôn hiện dưới tranh và sáng theo giọng,
   chạm sai không trừ điểm. Các bước chưa có dữ liệu ở bản mẫu (reader unit trước, ôn xoay vòng) hiện ô xám.
   Cần: pb-core.js (PB.el, PB.speak, PB.playFile...), dữ liệu unit.bigbook, unit.story, unit.clips, unit.days[n].steps. */
(function () {
  'use strict';
  var PB = window.PB, el = PB.el;

  /* ---------- tiện ích âm thanh ---------- */
  function normKey(t) { return String(t).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* Phát một dòng: ưu tiên clip có khoá (l.clip), rồi file theo chữ, không có thì giọng máy. onFrac(0..1) để tô sáng chữ. */
  /* Giọng Cô Hươu tiếng Việt: khoá theo chữ (chữ thường, bỏ dấu câu), bảng PB.viAudio nạp từ data/vi.js.
     Câu nào có file thu thì phát file; chưa có thì giọng máy tiếng Việt như trước. */
  function viKey(t) { return String(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim(); }
  PB.viPath = function (t) { var m = PB.viAudio; return (m && m[viKey(t)]) || null; };
  PB.playLine = function (l, onFrac) {
    /* câu có nhiều người nói (reader hỏi – đáp): phát lần lượt từng người, đúng tệp giọng của người đó (data/vai.js) */
    if (l.parts && l.parts.length) {
      var run0 = PB.run, nghe0 = PB.lanNghe, lan0 = (PB.lanPhat = (PB.lanPhat || 0) + 1); if (l.parts.length > 1 && onFrac) onFrac(0.5);
      return l.parts.reduce(function (p, x) { return p.then(function () { if (run0 === PB.run && lan0 === PB.lanPhat && nghe0 === PB.lanNghe) return PB.playLine({ who: x[0], text: x[1], path: x[2] }, l.parts.length > 1 ? null : onFrac); }); }, Promise.resolve()).then(function () { if (onFrac) onFrac(1); });
    }
    var u = PB.unit, path = null, vi = l.lang === 'vi';
    function tts() { return PB.speakTTS(l.text, vi ? { lang: 'vi-VN' } : undefined); }
    if (vi) path = PB.viPath(l.text);
    else if (l.path) path = l.path;
    else if (l.clip && u.clips && u.clips[l.clip]) path = u.clips[l.clip];
    else if (l.who && PB.giongCua && PB.giongCua(l.who, l.text)) path = PB.giongCua(l.who, l.text);
    else if (u.audio && u.audio[normKey(l.text)]) path = u.audio[normKey(l.text)];
    if (!path && !vi && !l.clip && u.audio) {   /* câu ghép nhiều câu: mọi câu con đã có file thì phát nối nhau (riêng Woof giữ nguyên như chị dặn) */
      var parts = String(l.text).split(/(?<=[!?.])\s+/).map(normKey).filter(Boolean);
      if (parts.length > 1 && parts.every(function (k) { return u.audio[k] && k !== 'woof'; })) { if (onFrac) onFrac(0.5); return PB.speak(l.text).then(function () { if (onFrac) onFrac(1); }); }
    }
    var myRun = PB.run;
    if (!path) { if (onFrac) onFrac(0.5); return tts().then(function () { if (onFrac) onFrac(1); }); }
    return new Promise(function (res) {
      var done = false; function fin() { if (!done) { done = true; if (onFrac) onFrac(1); res(); } }
      try {
        var a = new Audio(PB.mediaUrl(path)); PB.setCurAudio(a);
        a.ontimeupdate = function () { if (onFrac && a.duration) onFrac(a.currentTime / a.duration); };
        a.onended = fin; a.onerror = function () { tts().then(fin); };
        setTimeout(fin, vi ? 20000 : 9000);
        a.play().catch(function () { tts().then(fin); });
      } catch (e) { tts().then(fin); }
      if (myRun !== PB.run) fin();
    });
  };
  /* Thu giọng con và đo "có tiếng hay không". Máy KHÔNG nhận dạng lời và KHÔNG chấm đúng sai; giọng chỉ nằm trong máy của con.
     Trả {url, heard}: heard = 'ok' (có tiếng) | 'quiet' (tiếng quá nhỏ) | 'none' (không thấy tiếng) | 'nomic' (không có mic: máy không phán đoán). */
  PB.record = async function (ms) {
    var s, ac = null, iv = null, peak = 0, voiced = 0, metered = false;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { await PB.wait(ms); return { url: null, heard: 'nomic' }; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      var an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(s).connect(an);
      var buf = new Float32Array(an.fftSize); metered = true;
      iv = setInterval(function () {
        an.getFloatTimeDomainData(buf); var sum = 0;
        for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length); if (rms > peak) peak = rms; if (rms > 0.02) voiced += 80;
      }, 80);
    } catch (e) { metered = false; }
    try {
      var rec = new MediaRecorder(s), ch = [];
      rec.ondataavailable = function (e) { ch.push(e.data); };
      var stopped = new Promise(function (r) { rec.onstop = r; });
      rec.start(); await PB.wait(ms); rec.stop(); await stopped;
      var url = URL.createObjectURL(new Blob(ch, { type: rec.mimeType }));
      return { url: url, heard: !metered ? 'nomic' : voiced >= 240 ? 'ok' : peak > 0.012 ? 'quiet' : 'none' };
    } catch (e) { await PB.wait(ms); return { url: null, heard: 'nomic' }; }
    finally { if (iv) clearInterval(iv); try { if (ac) ac.close(); } catch (e2) { /* bỏ qua */ } s.getTracks().forEach(function (t) { t.stop(); }); }
  };

  /* ---------- Cô Hươu nói khi bé chưa có tiếng ---------- */
  /* Lời Cô Hươu: mỗi câu có bản Anh và bản Việt. Cách pha theo unit (u.huou.mode):
     'vi+en' (unit 1–2): nói Việt rồi Anh; 'en+vi' (unit 3–4): nói Anh rồi Việt;
     'mix' (unit 5 trở đi): mỗi lần chỉ MỘT thứ tiếng, cứ every lần thì 1 lần tiếng Việt (mặc định 2 Anh : 1 Việt), không bao giờ hai thứ tiếng cùng lúc. */
  var HUOU = {
    later: ["Hmm? Let's try again later!", 'Ừm? Mình thử lại sau nhé!'],
    big: ['A big voice, please!', 'Con nói to hơn nhé!'],
    again: ['Again! Your turn!', 'Đến lượt con!'],
    good: ['Good try!', 'Con cố gắng giỏi lắm!'],
    yes: ['Yes!', 'Giỏi quá!'],
    askme: ['Now you ask me!', 'Con hỏi Cô Hươu nhé!']
  };
  PB.huouSay = function (key) {                  /* trả về danh sách [{lang, text}] sẽ nói */
    var pair = HUOU[key], cfg = (PB.unit && PB.unit.huou) || { mode: 'en' };
    var en = { lang: 'en', text: pair[0] }, vi = { lang: 'vi', text: pair[1] };
    if (cfg.mode === 'vi+en') return [vi, en];
    if (cfg.mode === 'en+vi') return [en, vi];
    if (cfg.mode === 'mix') { PB.huouN = (PB.huouN || 0) + 1; return [PB.huouN % (cfg.every || 3) === 0 ? vi : en]; }
    return [en];
  };
  PB.huou = async function (ctx, host, key) {
    var seq = PB.huouSay(key);
    var b = el('div', 'pb-bubble huou', '🦌 ' + seq.map(function (x) { return '<span lang="' + x.lang + '">' + PB.esc(x.text) + '</span>'; }).join(' ')); host.appendChild(b);
    for (var i = 0; i < seq.length; i++) { await PB.playLine({ text: seq[i].text, who: 'huou', lang: seq[i].lang }); if (!ctx.alive()) break; }
    await PB.wait(300); b.remove();
  };

  /* Hàng đợi vòng lại: câu/thẻ nào bé chưa có tiếng thì xếp về cuối bước; mỗi câu vòng lại tối đa 2 lần rồi đi tiếp (ghi cho bố mẹ). */
  PB.queue = function (items) {
    var tries = new Map();
    var q = {
      list: items.slice(),
      round: function (it) { return tries.get(it) || 0; },
      miss: function (it) { var n = (tries.get(it) || 0) + 1; tries.set(it, n); if (n > 2) return false; q.list.push(it); return true; }
    };
    return q;
  };

  /* Thanh ba bước: 👂 Nghe → 🎤 Nói → 🔊 So với mẫu */
  PB.cue = function (labels) {
    var L = labels || [['👂', 'Nghe'], ['🎤', 'Nói'], ['🔊', 'So']];
    var d = el('div', 'pb-cue', ''); d.dataset.at = '0';
    L.forEach(function (x, i) { if (i) d.appendChild(el('i', 'arr', '›')); d.appendChild(el('span', 'c c' + (i + 1), '<b aria-hidden="true">' + x[0] + '</b>' + PB.esc(x[1]))); });
    return d;
  };
  /* Một lượt nhắc lại: máy nói mẫu → con nói (thu, nghe lại giọng con) → nghe mẫu lần nữa. Không chấm điểm.
     o: strip (thanh có sẵn), labels, model:false (bỏ bước nghe), so(strip) (cách "so với mẫu"), ms, q + item (hàng đợi vòng lại), label (ghi cho bố mẹ).
     Trả {heard, again, dead}. */
  PB.turn = async function (ctx, host, model, o) {
    o = o || {};
    var own = !o.strip, strip = o.strip || PB.cue(o.labels); if (own) host.appendChild(strip);
    var play = typeof model === 'function' ? model : function () { return PB.playLine(model); };
    function done(r) { if (own) strip.remove(); return r; }
    var round = o.q ? o.q.round(o.item) : 0;
    if (round) { await PB.huou(ctx, host, 'again'); if (!ctx.alive()) return done({ dead: true }); }
    strip.dataset.at = '1';
    if (o.model !== false) await play();
    if (!ctx.alive()) return done({ dead: true });
    strip.dataset.at = '2';
    /* Chỉ MỘT chỗ báo "nói đi": chính ô 🎤 trong thanh ba bước phình to, nhấp nháy và chạy vạch thời gian. Không thêm nút Nói thứ hai (bé tưởng là nút bấm). */
    var ms = o.ms || 3200;
    strip.style.setProperty('--rec-ms', ms + 'ms'); strip.classList.add('recording');
    var r = await PB.record(ms); strip.classList.remove('recording');
    if (!ctx.alive()) return done({ dead: true });
    var heard = (r && r.heard) || 'nomic', url = r && r.url;
    if (url && (heard === 'ok' || heard === 'quiet')) { var a = new Audio(url); PB.setCurAudio(a); await new Promise(function (res) { a.onended = res; a.onerror = res; a.play().catch(res); }); }
    if (!ctx.alive()) return done({ dead: true });
    var miss = heard === 'none' || heard === 'quiet', again = false;
    if (miss && o.q) {
      again = o.q.miss(o.item);
      if (again) { strip.dataset.at = '0'; await PB.huou(ctx, host, heard === 'quiet' ? 'big' : 'later'); return done({ heard: heard, again: true }); }
      if (PB.dayWeak && o.label) PB.dayWeak.push(o.label);
      await PB.huou(ctx, host, 'good');
    }
    if (!ctx.alive()) return done({ dead: true });
    strip.dataset.at = '3';
    if (o.so) await o.so(strip); else await play();
    strip.dataset.at = '4';
    if (round && !miss && ctx.alive()) await PB.huou(ctx, host, 'yes');
    return done({ heard: heard, again: false });
  };

  /* ---------- khung một bước ---------- */
  var ICON = { thetu: '🃏', doc: '📕', bb: '📖', truyen: '🎞️', hoidap: '💬', am: '🔤', game: '🎮', yt: '🎵', later: '⏳' };
  PB.stepFrame = function (host, st, k, total, onDone, dayNo) {
    var id = PB.newRun();
    host.innerHTML = '';
    var stage = el('section', 'pb-stage pb-step');
    var top = el('div', 'pb-top');
    var chips = el('div', 'pb-chips');
    (st.chips || []).forEach(function (c) { chips.appendChild(el('span', 'pb-chip', '<b aria-hidden="true">' + c[0] + '</b>' + PB.esc(c[1]))); });
    var dots = el('div', 'pb-dots');
    for (var i = 0; i < total; i++) dots.appendChild(el('i', i < k ? 'on' : (i === k ? 'cur' : '')));
    top.append(chips, dots);
    var play = el('div', 'pb-play');
    var foot = el('div', 'pb-foot', '<span class="pb-parent">' + PB.esc(st.parent || '') + '</span>');
    stage.append(top, play, foot); host.appendChild(stage);
    var ctx = {
      id: id, play: play, stage: stage, day: dayNo, alive: function () { return id === PB.run; },
      next: function (label) {
        PB.stopAudio(); PB.setReplay && PB.setReplay(null);
        var d = el('div', 'pb-end small');
        d.innerHTML = '<div class="pb-star" aria-hidden="true">⭐</div>';
        var b = el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>' + PB.esc(label || 'Tiếp'));
        b.onclick = onDone; d.appendChild(b);
        play.innerHTML = ''; play.appendChild(d); PB.confetti(play); PB.sfx.ok();
      }
    };
    return ctx;
  };

  /* ---------- tranh sách: một trang có chữ dưới tranh ---------- */
  function wordsHtml(text) {
    return text.split(/\s+/).map(function (w) { return '<span class="w">' + PB.esc(w) + '</span>'; }).join(' ');
  }
  function whoIcon(w) { return w === 'me' ? '👩' : w === 'bong' ? '👧' : w === 'huou' ? '🦌' : '🧒'; }
  function bookPage(pg, o) {
    o = o || {};
    var box = el('figure', 'pb-bpage');
    var img = el('img'); img.alt = ''; img.src = PB.mediaUrl(pg.img); box.appendChild(img);
    var cap = el('figcaption', 'pb-btext');
    if (!o.hideText) pg.lines.forEach(function (l) {
      var d = el('div', 'ln ' + l.who, '<i class="who" aria-hidden="true">' + whoIcon(l.who) + '</i><span class="tx">' + wordsHtml(l.text) + '</span>');
      cap.appendChild(d);
    });
    box.appendChild(cap);
    return box;
  }
  function hl(lineEl) {
    var ws = lineEl.querySelectorAll('.w');
    return function (f) {
      var n = f >= 1 ? 0 : Math.min(ws.length, Math.floor(f * ws.length) + 1);
      ws.forEach(function (w, k) { w.classList.toggle('lit', k < n); });
    };
  }
  /* chờ một điều kiện (ngắt khi màn đã đổi) */
  function until(ctx, fn) { return new Promise(function (r) { var iv = setInterval(function () { if (fn() || !ctx.alive()) { clearInterval(iv); r(); } }, 150); }); }
  async function readPage(ctx, pgEl, pg) {
    var lines = pgEl.querySelectorAll('.ln');
    for (var i = 0; i < pg.lines.length; i++) {
      if (!ctx.alive()) return;
      lines[i] && lines[i].classList.add('now');
      await PB.playLine(pg.lines[i], lines[i] ? hl(lines[i]) : null);
      lines[i] && lines[i].classList.remove('now');
      await PB.wait(120);
    }
  }
  function thumbs(ctx, pages, correctIdx, label, onRight) {
    /* ba tranh trang để chọn; chạm sai: lắc nhẹ, máy đọc lại, trang đúng sáng lên; luôn kết bằng đáp án đúng */
    var row = el('div', 'pb-choices'), wrong = 0, fin = false;
    pages.forEach(function (p, i) {
      var b = el('button', 'pb-choice', ''); b.setAttribute('aria-label', 'trang ' + (p.n));
      var im = el('img'); im.alt = ''; im.src = PB.mediaUrl(p.img); b.appendChild(im);
      b.onclick = async function () {
        if (fin || !ctx.alive()) return;
        if (i === correctIdx) { fin = true; b.classList.add('right'); PB.sfx.ok(); await PB.wait(250); onRight(); return; }
        wrong++; b.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b.classList.remove('wob'); }, 500);
        if (wrong >= 2) row.children[correctIdx].classList.add('hint');
        if (label) await label();
      };
      row.appendChild(b);
    });
    return row;
  }
  function pick(arr, n, not) { var a = PB.shuffle(arr.filter(function (x) { return x !== not; })); return a.slice(0, n); }

  /* ---------- 1. thẻ từ ---------- */
  var S = {};
  /* Chạm thẻ: 👂 máy nói từ → 🎤 con nói theo → 🔊 nghe mẫu lần nữa. Thẻ nào máy chưa thấy tiếng thì ở lại (có 🔁), tối đa 2 lần vòng lại. */
  S.thetu = async function (ctx, st) {
    var u = PB.unit, seen = {}, busy = false, grid = el('div', 'pb-cards');
    var hint = el('p', 'pb-note', '👆'), cue = PB.cue(), q = PB.queue(u.words.map(function (w) { return w.w; }));
    u.words.forEach(function (w) {
      var c = el('button', 'pb-wc', ''); c.append(PB.actPic(w), el('b', null, PB.esc(w.w)));
      c.onclick = async function () {
        if (busy || !ctx.alive() || seen[w.w]) return;
        busy = true; c.classList.remove('again'); c.classList.add('now');
        var r = await PB.turn(ctx, ctx.play, function () { return PB.sayWord(w, ''); }, { strip: cue, ms: 2600, q: q, item: w.w, label: w.w });
        if (!ctx.alive()) return;
        c.classList.remove('now'); cue.dataset.at = '0'; busy = false;
        if (r.again) { c.classList.add('again'); return; }
        c.classList.add('seen'); seen[w.w] = 1;
        if (Object.keys(seen).length >= u.words.length) ctx.next();
      };
      grid.appendChild(c);
    });
    ctx.play.append(grid, hint, cue);
    await PB.speak('Look! Listen!');
  };

  /* ---------- 2. big book ---------- */
  S.bb = async function (ctx, st) {
    var bb = PB.unit.bigbook, P = bb.pages, mode = st.mode, part = st.part || 'a';
    var area = el('div', 'pb-bbarea'); ctx.play.appendChild(area);
    function show(i, o) { area.innerHTML = ''; var pe = bookPage(P[i], o); area.appendChild(pe); return pe; }
    function sing(i) { var pe = show(i); return readPage(ctx, pe, P[i]).then(function () { return pe; }); }

    if (mode === 1 && part === 'a') {            /* nghe cả quyển, rồi chạm đúng tranh (3 câu) */
      var play = el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>Nghe'); area.appendChild(play);
      await new Promise(function (r) { play.onclick = r; }); if (!ctx.alive()) return;
      for (var i = 0; i < P.length; i++) { await sing(i); if (!ctx.alive()) return; await PB.wait(300); }
      var asks = [2, 4, 6];  /* trang 3 (It's blue!), trang 5 (It's pink!), trang 7 (It's white!) */
      for (var q = 0; q < asks.length; q++) {
        var ci = asks[q], opts = [ci].concat(pick([0, 1, 3, 5, 7, 2, 4, 6], 2, ci)); opts = PB.shuffle(opts);
        area.innerHTML = '';
        var line = P[ci].lines[P[ci].lines.length - 1];
        var ear = el('button', 'pb-btn', '<b aria-hidden="true">🔊</b>'); ear.onclick = function () { PB.playLine(line); };
        var okd = false;
        var row = thumbs(ctx, opts.map(function (x) { return { img: P[x].img, n: x + 1 }; }), opts.indexOf(ci), function () { return PB.playLine(line); }, function () { okd = true; });
        area.append(ear, row);
        await PB.playLine(line);
        await until(ctx, function () { return okd; });
        if (!ctx.alive()) return;
      }
      ctx.next(); return;
    }
    /* phần b: mỗi trang là một lượt 👂 máy đọc cả trang → 🎤 con nói → 🔊 nghe lại câu cuối.
       Trang nào máy chưa thấy tiếng thì xếp lại cuối bước (tối đa 2 lần). */
    async function pageTurn(q, i) {
      var pe = show(i), last = P[i].lines[P[i].lines.length - 1];
      return PB.turn(ctx, area, function () { return readPage(ctx, pe, P[i]); }, { q: q, item: i, label: 'p.' + (i + 1), so: function () { return PB.playLine(last); } });
    }
    async function repeatPages(seq) {
      var q = PB.queue(seq);
      for (var j = 0; j < q.list.length; j++) { await pageTurn(q, q.list[j]); if (!ctx.alive()) return; }
      ctx.next();
    }
    if (mode === 1 && part === 'b') { return repeatPages([0, 1]); }      /* nói theo 2 trang */
    if (mode === 2 && part === 'a') {            /* dừng ở trang đoán, chọn tranh trang sau (3 câu) */
      var pairs = [[1, 2], [3, 4], [5, 6]];
      for (var k = 0; k < pairs.length; k++) {
        var cur = pairs[k][0], nxt = pairs[k][1];
        await sing(cur); if (!ctx.alive()) return;
        var opts2 = PB.shuffle([nxt].concat(pick([0, 1, 2, 3, 4, 5, 6, 7].filter(function (x) { return x !== cur; }), 2, nxt)));
        var done = false;
        var guess = el('div', 'pb-guess', '<span class="big" aria-hidden="true">❓</span>');
        var row2 = thumbs(ctx, opts2.map(function (x) { return { img: P[x].img, n: x + 1 }; }), opts2.indexOf(nxt), function () { return readPage(ctx, area.querySelector('.pb-bpage'), P[cur]); }, function () { done = true; });
        area.append(guess, row2);
        await until(ctx, function () { return done; });
        if (!ctx.alive()) return;
        await sing(nxt);
      }
      ctx.next(); return;
    }
    if (mode === 2 && part === 'b') { return repeatPages([2, 3, 4]); }  /* nói cùng 3 trang + động tác */
    if (mode === 3 && part === 'a') {            /* câu che một từ, chọn thẻ từ (tranh kèm chữ) điền vào ô */
      var cases = [{ pg: 2, w: 'blue' }, { pg: 5, w: 'orange' }, { pg: 6, w: 'white' }];
      for (var c = 0; c < cases.length; c++) {
        var cs = cases[c], pgd = P[cs.pg], last = pgd.lines[pgd.lines.length - 1];
        area.innerHTML = '';
        var fig = el('figure', 'pb-bpage'); var im = el('img'); im.alt = ''; im.src = PB.mediaUrl(pgd.img); fig.appendChild(im);
        var cap = el('figcaption', 'pb-btext');
        var tw = last.text.split(/\s+/).map(function (x) {
          var bare = x.replace(/[^A-Za-z]/g, '').toLowerCase();
          return bare === cs.w ? '<span class="gap">&nbsp;</span>' + PB.esc(x.replace(/[A-Za-z]/g, '')) : '<span class="w">' + PB.esc(x) + '</span>';
        }).join(' ');
        cap.innerHTML = '<div class="ln ' + last.who + '"><i class="who" aria-hidden="true">' + whoIcon(last.who) + '</i><span class="tx">' + tw + '</span></div>';
        fig.appendChild(cap); area.appendChild(fig);
        var ws = PB.unit.words, cho = PB.shuffle([cs.w].concat(pick(ws.map(function (x) { return x.w; }), 2, cs.w)));
        var row3 = el('div', 'pb-choices words'), got = false, wrong = 0;
        cho.forEach(function (wd) {
          var wobj = ws.filter(function (x) { return x.w === wd; })[0];
          var b = el('button', 'pb-wc small', ''); b.append(PB.actPic(wobj), el('b', null, PB.esc(wd)));
          b.onclick = async function () {
            if (got || !ctx.alive()) return;
            if (wd === cs.w) { got = true; b.classList.add('right'); PB.sfx.ok(); var gp = cap.querySelector('.gap'); gp.textContent = wd; gp.classList.add('filled'); await PB.playLine(last, hl(cap.querySelector('.ln'))); }
            else { wrong++; b.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b.classList.remove('wob'); }, 500); if (wrong >= 2) row3.children[cho.indexOf(cs.w)].classList.add('hint'); }
          };
          row3.appendChild(b);
        });
        area.appendChild(row3);
        await PB.playLine(pgd.lines[0].who === 'me' && pgd.lines.length > 1 ? pgd.lines[0] : { text: 'Listen!' });
        await until(ctx, function () { return got; });
        await PB.wait(500); if (!ctx.alive()) return;
      }
      ctx.next(); return;
    }
    if (mode === 3 && part === 'b') { return repeatPages([2, 5, 6, 0, 3]); }  /* nói cả câu vừa điền + 2 trang nữa */
    if (mode === 4 && part === 'a') {            /* nghe nhanh cả quyển */
      for (var n = 0; n < P.length; n++) { await sing(n); if (!ctx.alive()) return; }
      ctx.next(); return;
    }
    if (mode === 4 && part === 'b') {            /* con kể: chỉ có tranh, máy nói nửa câu đầu, con nói nốt */
      var q4 = PB.queue(P.map(function (_, i) { return i; }));
      for (var t = 0; t < q4.list.length; t++) {
        var ti = q4.list[t], pgd4 = P[ti];
        area.innerHTML = ''; var pe2 = bookPage(pgd4, { hideText: q4.round(ti) === 0 }); area.appendChild(pe2);
        await PB.turn(ctx, area, function () { return pgd4.lines.length > 1 ? PB.playLine(pgd4.lines[0]) : PB.wait(600); }, {
          q: q4, item: ti, label: 'p.' + (ti + 1),
          so: function (strip) { area.innerHTML = ''; var pe3 = bookPage(pgd4); area.append(pe3, strip); return readPage(ctx, pe3, pgd4); }
        });
        if (!ctx.alive()) return;
      }
      ctx.next(); return;
    }
  };

  /* ---------- 3. truyện khung ---------- */
  S.truyen = async function (ctx, st) {
    var story = PB.unit.story, area = el('div', 'pb-bbarea'); ctx.play.appendChild(area);
    var lines = []; story.parts.forEach(function (p, pi) { p.lines.forEach(function (l) { lines.push(Object.assign({ part: pi + 1 }, l)); }); });
    var words = PB.unit.words; function act(c) { return words.filter(function (w) { return w.w === c; })[0]; }
    function shown(l) { return (st.ten && st.ten !== 'Bông') ? Object.assign({}, l, { text: l.text.replace('Bông', st.ten), clip: (l.clip === 'st11_q_like_bong' ? null : l.clip) }) : l; }
    function frame(l, hidePic) {
      var fg = el('figure', 'pb-bpage story'); var w = act(l.pic);
      if (hidePic) fg.appendChild(el('div', 'pb-hidepic', '❓'));
      else { var im = el('img'); im.alt = ''; im.src = PB.mediaUrl(w.act); fg.appendChild(im); }
      var cap = el('figcaption', 'pb-btext');
      cap.appendChild(el('div', 'ln ' + l.who, '<i class="who" aria-hidden="true">' + whoIcon(l.who) + '</i><span class="tx">' + wordsHtml(shown(l).text) + '</span>'));
      fg.appendChild(cap); return fg;
    }
    async function sayLine(l, fg) { var le = fg.querySelector('.ln'); le && le.classList.add('now'); await PB.playLine(shown(l), le ? hl(le) : null); le && le.classList.remove('now'); }
    var mode = st.mode;
    if (mode === 'l1') {                         /* nghe, chạm tranh */
      var wcl = { text: 'What colour is it?', who: 'me' };
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i]; area.innerHTML = '';
        var tapNow = !!l.tap && !st.noTap;
        var fg = frame(l, tapNow); area.appendChild(fg);
        await sayLine(l, fg); if (!ctx.alive()) return;
        if (tapNow) {                            /* câu có đồ vật: chạm đúng tranh trong 3 tranh */
          var ear = el('button', 'pb-btn', '<b aria-hidden="true">🔊</b>'); (function (ll) { ear.onclick = function () { PB.playLine(ll); }; })(l);
          var ids = PB.shuffle([l.pic].concat(pick(words.map(function (x) { return x.w; }), 2, l.pic))), done = false, wr = 0;
          var row = el('div', 'pb-choices words');
          ids.forEach(function (cw) {
            var b = el('button', 'pb-wc small', ''); b.append(PB.actPic(act(cw)));
            b.onclick = function () { if (done) return; if (cw === l.pic) { done = true; b.classList.add('right'); PB.sfx.ok(); } else { wr++; b.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b.classList.remove('wob'); }, 500); if (wr >= 2) row.children[ids.indexOf(l.pic)].classList.add('hint'); } };
            row.appendChild(b);
          });
          area.append(ear, row);
          await until(ctx, function () { return done; });
          if (!ctx.alive()) return;
          area.innerHTML = ''; var fg2 = frame(l); area.appendChild(fg2); await PB.wait(500);
        }
        await PB.wait(200);
      }
      ctx.next(); return;
    }
    if (mode === 'l2') {                         /* nghe lại rồi nói các câu lặp */
      var qj = PB.queue(lines.map(function (_, i) { return i; }));
      for (var j = 0; j < qj.list.length; j++) {
        var ij = qj.list[j], lj = lines[ij]; area.innerHTML = ''; var fgj = frame(lj); area.appendChild(fgj);
        if (lj.who !== 'bong') { await sayLine(lj, fgj); if (!ctx.alive()) return; continue; }
        /* câu của Bông: 👂 nghe → 🎤 con nói → 🔊 nghe lại */
        await PB.turn(ctx, area, function () { return sayLine(lj, fgj); }, { q: qj, item: ij, label: lj.text, ms: 3600, so: function () { return sayLine(lj, fgj); } });
        if (!ctx.alive()) return;
      }
      ctx.next(); return;
    }
    if (mode === 'l3') {                         /* thay tên mình, con kể */
      var inp = el('input', 'pb-name'); inp.type = 'text'; inp.placeholder = 'Tên con'; inp.maxLength = 14; inp.setAttribute('aria-label', 'Tên con');
      var go = el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>Kể');
      area.append(el('div', 'pb-bubble', '🧒 ➜ 👤'), inp, go);
      await new Promise(function (r) { go.onclick = r; }); if (!ctx.alive()) return;
      st.ten = (inp.value || '').trim() || 'Bông';
      var qk = PB.queue(lines.map(function (_, i) { return i; }));
      for (var k = 0; k < qk.list.length; k++) {
        var ik = qk.list[k], lk = lines[ik]; area.innerHTML = '';
        var fgk = frame(lk, false); area.appendChild(fgk);
        if (lk.who !== 'bong') { await sayLine(lk, fgk); await PB.wait(200); continue; }
        /* con kể câu của Bông: 👀 nhìn tranh → 🎤 con nói → 🔊 nghe mẫu */
        await PB.turn(ctx, area, function () { return PB.wait(700); }, { labels: [['👀', 'Nhìn'], ['🎤', 'Nói'], ['🔊', 'So']], q: qk, item: ik, label: lk.text, ms: 3600, so: function () { return sayLine(lk, fgk); } });
        if (!ctx.alive()) return;
      }
      ctx.next(); return;
    }
  };

  /* ---------- 4. nghe câu hỏi → trả lời (thang 4 bậc qua 4 ngày) ----------
     bậc 1 (ngày 49): có khung xám "It's ___"; bậc 2 (ngày 50): chọn màu rồi nói, có khung "I like ___";
     bậc 3 (ngày 51): không khung, có nút 💡 gợi ý; bậc 4 (ngày 52): tự trả lời + con hỏi ngược Cô Hươu.
     Mỗi lượt: 👂 nghe câu hỏi → 🎤 con trả lời → 🔊 nghe mẫu. Câu chưa có tiếng thì vòng lại cuối bước và hiện khung rõ hơn. */
  S.hoidap = async function (ctx, st) {
    var u = PB.unit, words = u.words, area = el('div', 'pb-bbarea'); ctx.play.appendChild(area);
    function act(c) { return words.filter(function (w) { return w.w === c; })[0]; }
    var qs = st.qs, lv = st.lv || 1, q = PB.queue(qs.map(function (_, i) { return i; }));
    function frameBubble(html) { return el('div', 'pb-bubble mine sample frame', html); }
    for (var i = 0; i < q.list.length; i++) {
      var qi = q.list[i], it = qs[qi], round = q.round(qi); area.innerHTML = '';
      var strip = PB.cue(), showFrame = lv <= 2 || round > 0;
      if (it.t === 'ask') {
        var w = act(it.w), card = el('div', 'pb-wc big', ''); card.append(PB.actPic(w));
        var fr = frameBubble('👧 It’s <span class="blank">___</span>!');
        area.append(card, el('div', 'pb-bubble', '👩 What colour is it?'));
        if (showFrame) area.appendChild(fr);
        if (!showFrame && lv === 3) {
          var help = el('button', 'pb-btn small', '<b aria-hidden="true">💡</b>');
          help.setAttribute('aria-label', 'gợi ý');
          help.onclick = function () { fr.parentNode || area.insertBefore(fr, strip); help.remove(); };
          area.appendChild(help);
        }
        area.appendChild(strip);
        await PB.turn(ctx, area, { text: 'What colour is it?', who: 'me' }, {
          strip: strip, q: q, item: qi, label: 'It’s ' + it.w, ms: 3400,
          so: function () { fr.innerHTML = '👧 ' + PB.esc("It’s " + it.w + '!'); if (!fr.parentNode) area.insertBefore(fr, strip); return PB.playLine({ text: "It's " + it.w + '!', who: 'bong' }); }
        });
      } else if (it.t === 'like') {
        var row = el('div', 'pb-choices words'), got = false, fin = false;
        var fr2 = frameBubble('👧 I like <span class="blank">___</span>.');
        words.forEach(function (wd) {
          var b = el('button', 'pb-wc small', ''); b.append(PB.swatch(wd, 'big'), el('b', null, PB.esc(wd.w)));
          b.onclick = async function () {
            if (got || !ctx.alive()) return; got = true; b.classList.add('right');
            await PB.turn(ctx, area, null, {
              strip: strip, model: false, q: q, item: qi, label: 'I like ' + wd.w, ms: 3400,
              so: function () { fr2.innerHTML = '👧 ' + PB.esc('I like ' + wd.w + '!'); if (!fr2.parentNode) area.insertBefore(fr2, strip); return PB.playLine({ text: 'I like ' + wd.w + '!', who: 'bong', clip: 'like_' + wd.w }); }
            });
            fin = true;
          };
          row.appendChild(b);
        });
        area.append(el('div', 'pb-bubble', '🦌 What colour do you like?'), row);
        if (showFrame) area.appendChild(fr2);
        area.appendChild(strip); strip.dataset.at = '1';
        await PB.playLine({ text: 'What colour do you like?', who: 'huou', clip: 'q_like' }); if (!ctx.alive()) return;
        await until(ctx, function () { return fin; });
        if (!ctx.alive()) return;
      } else if (it.t === 'askback') {
        /* con hỏi ngược: con là người hỏi, Cô Hươu trả lời */
        var w3 = act(it.w), card3 = el('div', 'pb-wc big', ''); card3.append(PB.actPic(w3));
        var fr3 = frameBubble('👧 What colour is it? <span class="blank">❓</span>');
        var strip3 = PB.cue([['👀', 'Nhìn'], ['🎤', 'Hỏi'], ['🦌', 'Hươu']]);
        area.append(el('div', 'pb-bubble', '🦌 ❓'), card3);
        if (round > 0) area.appendChild(fr3);   /* chỉ lượt quay lại mới có khung xám; lượt đầu bé nghe mẫu rồi hỏi, không cần đọc chữ */
        area.appendChild(strip3);
        if (round === 0) { await PB.huou(ctx, area, 'askme'); if (!ctx.alive()) return; }   /* Cô Hươu mời bé hỏi */
        await PB.turn(ctx, area, { text: 'What colour is it?', who: 'me' }, {
          strip: strip3, q: q, item: qi, label: 'What colour is it?', ms: 3400,
          so: function () { return PB.playLine({ text: "It's " + it.w + '!', who: 'huou' }); }
        });
      }
      if (!ctx.alive()) return;
      await PB.wait(500);
    }
    ctx.next();
  };

  /* ---------- 4b. đọc: Reader «Puppy's Colours» ----------
     mode a: nghe cả truyện (chữ sáng theo giọng) rồi nghe một câu, chạm đúng trang.
     mode b: nhìn tranh → con nói lại → máy hiện chữ và đọc mẫu. Câu chưa có tiếng thì vòng lại, lần vòng lại có chữ sẵn. */
  S.doc = async function (ctx, st) {
    var RD = PB.unit.reader, P = RD.pages, area = el('div', 'pb-bbarea'); ctx.play.appendChild(area);
    function pg(i, o) { var p = P[i]; return bookPage({ img: p.img, lines: [{ who: 'me', text: p.text, clip: p.clip }] }, o); }
    function show(i, o) { area.innerHTML = ''; var pe = pg(i, o); area.appendChild(pe); return pe; }
    function readFrame(pe, i) {
      var le = pe.querySelector('.ln'); le && le.classList.add('now');
      return PB.playLine({ text: P[i].text, clip: P[i].clip }, le ? hl(le) : null).then(function () { le && le.classList.remove('now'); });
    }
    if (st.mode === 'a') {
      var cover = el('figure', 'pb-bpage'); var ci0 = el('img'); ci0.alt = ''; ci0.src = PB.mediaUrl(P[8].img); cover.appendChild(ci0);
      cover.appendChild(el('figcaption', 'pb-btext', '<div class="ln me"><i class="who" aria-hidden="true">📕</i><span class="tx">' + PB.esc(RD.title) + '</span></div>'));
      var go = el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>Nghe'); area.append(cover, go);
      await new Promise(function (r) { go.onclick = r; }); if (!ctx.alive()) return;
      await PB.playLine({ text: RD.title, clip: 'rd11_title' });
      for (var i = 0; i < P.length; i++) { var pe = show(i); await readFrame(pe, i); if (!ctx.alive()) return; await PB.wait(250); }
      var asks = [3, 5, 7];                       /* "It's orange!", "It's green!", "It's pink!" */
      for (var a = 0; a < asks.length; a++) {
        var ci = asks[a], opts = PB.shuffle([ci].concat(pick([0, 1, 3, 5, 7], 2, ci))); area.innerHTML = '';
        var line = { text: P[ci].text, clip: P[ci].clip };
        var ear = el('button', 'pb-btn', '<b aria-hidden="true">🔊</b>'); ear.onclick = function () { PB.playLine(line); };
        var okd = false;
        var row = thumbs(ctx, opts.map(function (x) { return { img: P[x].img, n: x + 1 }; }), opts.indexOf(ci), function () { return PB.playLine(line); }, function () { okd = true; });
        area.append(ear, row);
        await PB.playLine(line);
        await until(ctx, function () { return okd; });
        if (!ctx.alive()) return;
      }
      ctx.next(); return;
    }
    var qb = PB.queue([0, 3, 4, 7, 8]);           /* mode b */
    for (var j = 0; j < qb.list.length; j++) {
      var ib = qb.list[j], round = qb.round(ib);
      show(ib, { hideText: round === 0 });
      await PB.turn(ctx, area, function () { return PB.wait(800); }, {
        labels: [['👀', 'Nhìn'], ['🎤', 'Nói'], ['🔊', 'So']], q: qb, item: ib, label: P[ib].text, ms: 4200,
        so: function (strip) { var pe2 = show(ib); area.appendChild(strip); return readFrame(pe2, ib); }
      });
      if (!ctx.alive()) return;
    }
    ctx.next();
  };

  /* ---------- 5. âm và chữ /p/ ---------- */
  S.am = async function (ctx, st) {
    var u = PB.unit, words = u.words, area = el('div', 'pb-bbarea'); ctx.play.appendChild(area);
    var pic = u.puppyPic ? PB.mediaUrl(u.puppyPic) : null;
    function pinkCard() { var c = el('div', 'pb-wc big'); c.append(PB.actPic(words.filter(function (w) { return w.w === 'pink'; })[0]), el('b', null, 'pink')); return c; }
    function puppyCard() { var c = el('div', 'pb-wc big'); var d = el('div', 'pb-act'); var im = el('img'); im.alt = ''; im.src = pic; d.appendChild(im); c.append(d, el('b', null, 'Puppy')); return c; }
    if (st.mode === 'listen') {                  /* nghe âm, làm hành động */
      var big = el('div', 'pb-letter', '<b>P</b><span>p</span>');
      var act = el('div', 'pb-bubble', '🖐️ ➜ 👄 <span class="pop">p! p! p!</span>');
      var row = el('div', 'pb-row'); row.append(pinkCard(), puppyCard());
      area.append(big, act, row);
      await PB.sayWord({ w: 'pink', snd: words.filter(function (w) { return w.w === 'pink'; })[0].snd }, ''); await PB.wait(200);
      await PB.playLine({ text: 'Puppy!', who: 'bong', clip: 'w_puppy' }); await PB.wait(500);
      var b = el('button', 'pb-btn primary', '<b aria-hidden="true">✔</b>Xong'); area.appendChild(b);
      await new Promise(function (r) { b.onclick = r; }); if (!ctx.alive()) return;
      ctx.next(); return;
    }
    /* mode 'match': chọn tranh có âm /p/ (3 lượt) */
    var rounds = [{ ok: 'pink', d: ['red', 'blue'] }, { ok: 'puppy', d: ['cat', 'rabbit'] }, { ok: 'pink', d: ['green', 'black'] }];
    for (var r0 = 0; r0 < rounds.length; r0++) {
      var rd = rounds[r0]; area.innerHTML = '';
      area.appendChild(el('div', 'pb-letter small', '<b>P</b><span>p</span>'));
      var row2 = el('div', 'pb-choices words'), got = false, wr = 0;
      var actMap = { red: 'red', blue: 'blue', green: 'green', black: 'black', pink: 'pink', cat: 'black', rabbit: 'white' };
      var all = PB.shuffle([rd.ok].concat(rd.d));
      all.forEach(function (k) {
        var b2 = el('button', 'pb-wc small', ''); var wObj = null;
        if (k === 'puppy') { var d = el('div', 'pb-act'); var im = el('img'); im.alt = ''; im.src = pic; d.appendChild(im); b2.append(d, el('b', null, 'Puppy')); }
        else { wObj = words.filter(function (w) { return w.w === actMap[k]; })[0]; b2.append(PB.actPic(wObj)); b2.appendChild(el('b', null, k === 'cat' ? 'cat' : k === 'rabbit' ? 'rabbit' : k)); }
        b2.onclick = function () {
          if (got) return;
          if (k === rd.ok) { got = true; b2.classList.add('right'); PB.sfx.ok(); }
          else { wr++; b2.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b2.classList.remove('wob'); }, 500); if (wr >= 2) row2.children[all.indexOf(rd.ok)].classList.add('hint'); }
        };
        row2.appendChild(b2);
      });
      area.appendChild(row2);
      await until(ctx, function () { return got; });
      await PB.wait(500); if (!ctx.alive()) return;
    }
    ctx.next();
  };

  /* ---------- 6. trò chơi: dùng các game có sẵn ---------- */
  S.game = function (ctx, st, host, onDone, dayNo) {
    PB.start(host, st.game, { day: dayNo, onExit: onDone });
  };

  /* ---------- 7. ô bài hát YouTube (trống) và 8. bước chưa có ở bản mẫu ---------- */
  function mmss(n) { n = n | 0; return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
  /* Thẻ thay video khi khung xem trước chặn YouTube, hoặc video không cho nhúng: bố mẹ mở YouTube ở tab khác. */
  function ytFallback(v, why) {
    var c = el('div', 'pb-ytcard');
    c.innerHTML = '<div class="pb-ytemo" aria-hidden="true">▶</div><b>' + PB.esc(v.title || '') + '</b><span>' + PB.esc(v.channel || '') + (v.len ? ' · ' + mmss(v.len) : '') + '</span>';
    var a = el('a', 'pb-btn', '<b aria-hidden="true">↗</b>Mở trên YouTube');
    a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id); a.target = '_blank'; a.rel = 'noopener';
    c.append(a, el('p', 'pb-note', why || 'Khung xem trước này không phát được video. Trên web thật video chạy ngay ở đây.'));
    return c;
  }
  /* Gắn trình phát YouTube (youtube-nocookie, không video gợi ý khác kênh). Lỗi bất kỳ thì hiện thẻ thay thế. */
  async function ytMount(ctx, host, v, onEnd) {
    var ok = await PB.ytLoad(); if (!ctx.alive()) return;
    if (!ok) { host.appendChild(ytFallback(v)); return; }
    var box = el('div', 'pb-yt'), slot = el('div'), dead = false; box.appendChild(slot); host.appendChild(box);
    function fail() { if (dead) return; dead = true; box.remove(); host.appendChild(ytFallback(v, 'Video này không cho phát trong web. Bố mẹ bấm “Mở trên YouTube” nhé.')); }
    try {
      new window.YT.Player(slot, { videoId: v.id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3 },
        events: { onError: fail, onStateChange: function (e) { if (e && e.data === 0 && onEnd) onEnd(); } } });
    } catch (e) { fail(); }
    setTimeout(function () { if (!dead && !box.querySelector('iframe')) fail(); }, 8000);
  }
  PB.ytMount = ytMount; PB.ytFallback = ytFallback;  /* cho web khung tổng quát (pbg-day.js) dùng lại đúng trình phát này */
  /* Cửa sổ xem một video ở mục Xem thêm, trình phát khoá như web Little Seed:
     một lớp chắn phủ kín khung YouTube nên bé chỉ chạm được phát/dừng, không bấm được tên video, logo, "More videos";
     không video gợi ý (rel=0); lúc dừng và lúc hết có màn riêng. Có nút phát/dừng, thanh tua, toàn màn hình.
     Sao: phát đủ PB.XT_WATCH giây (hoặc xem hết nếu clip ngắn hơn) thì gọi PB.xtReward(v), vỏ web lo cộng sao và giới hạn 3 sao mỗi ngày.
     Đóng bằng ✕, Esc hoặc chạm nền; đóng là gỡ khung phát nên video dừng. */
  PB.XT_WATCH = 30;
  PB.ytModal = function (v) {
    var old = document.getElementById('pb-ytmodal'); if (old) old.remove();
    PB.stopAudio && PB.stopAudio();
    var closed = false, failed = false, ready = false, seeking = false, rewarded = false, watched = 0, state = -1, player = null, timer = null;
    var ov = el('div', 'pb-ytmodal'); ov.id = 'pb-ytmodal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var card = el('div', 'pb-ytm-card'), head = el('div', 'pb-ytm-head');
    var t = el('b', 'pb-ytm-t', PB.esc(v.title || '')), x = el('button', 'pb-ytm-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Đóng video');
    var stage = el('div', 'pb-ytstage'), wrap = el('div', 'pb-yt lock'), slot = el('div');
    var shield = el('button', 'pb-yt-shield', '<span class="pb-yt-big" aria-hidden="true">▶</span><span class="pb-yt-say">Đang tải…</span>'); shield.type = 'button'; shield.setAttribute('aria-label', 'Phát hoặc dừng');
    var endBox = el('div', 'pb-yt-end'), again = el('button', 'pb-btn primary', '<b aria-hidden="true">↺</b>Xem lại'), done = el('button', 'pb-btn', '<b aria-hidden="true">✕</b>Đóng');
    again.type = 'button'; done.type = 'button';
    endBox.append(el('b', 'pb-yt-endt', 'Xem hết rồi!'), el('div', 'pb-row'));
    endBox.lastChild.append(again, done);
    wrap.append(slot, shield, endBox); wrap.dataset.mode = 'load';
    var bar = el('div', 'pb-yt-bar'), pp = el('button', 'pb-yt-ic', '▶'), seek = el('input', 'pb-yt-seek'), tm = el('span', 'pb-yt-tm', '0:00'), fsb = el('button', 'pb-yt-ic', '⛶');
    pp.type = 'button'; pp.setAttribute('aria-label', 'Phát hoặc dừng'); fsb.type = 'button'; fsb.setAttribute('aria-label', 'Toàn màn hình');
    seek.type = 'range'; seek.min = 0; seek.max = 100; seek.step = 1; seek.value = 0; seek.setAttribute('aria-label', 'Tua');
    if (!(wrap.requestFullscreen || wrap.webkitRequestFullscreen)) fsb.hidden = true;
    bar.append(pp, seek, tm, fsb);
    var say = el('p', 'pb-ytm-say', ''); say.setAttribute('aria-live', 'polite');
    stage.append(wrap, bar, say);
    head.append(t, x); card.append(head, stage); ov.appendChild(card); document.body.appendChild(ov);

    function mode(m) { wrap.dataset.mode = m; pp.textContent = m === 'play' ? '❚❚' : '▶'; }
    function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
    function close() {
      if (closed) return; closed = true; clearInterval(timer); document.removeEventListener('keydown', key, true);
      try { if (fsEl() === wrap) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* bỏ qua */ }
      try { player && player.destroy && player.destroy(); } catch (e) { /* bỏ qua */ }
      ov.remove(); if (PB.xtClosed) PB.xtClosed();
    }
    function key(e) { if (e.key === 'Escape') { if (fsEl()) return; e.stopPropagation(); close(); } }
    function fail() {
      if (failed || closed) return; failed = true; clearInterval(timer);
      stage.innerHTML = ''; stage.appendChild(ytFallback(v, 'Video này không cho phát trong web. Bố mẹ bấm “Mở trên YouTube” nhé.'));
    }
    function reward() {
      if (rewarded) return; rewarded = true;
      var r = PB.xtReward ? PB.xtReward(v) : null; if (!r) return;
      if (r.got) { say.textContent = '⭐ +1 sao! Hôm nay ' + r.n + '/' + r.max; say.className = 'pb-ytm-say pop'; PB.sfx && PB.sfx.ok && PB.sfx.ok(); }
      else if (r.already) { say.textContent = 'Bài này hôm nay đã nhận sao rồi.'; say.className = 'pb-ytm-say'; }
      else if (r.full) { say.textContent = 'Hôm nay đã nhận đủ ' + r.max + ' sao. Xem tiếp cho vui nhé!'; say.className = 'pb-ytm-say'; }
    }
    function toggle() {
      if (!ready || !player) return;
      try { if (state === 1) player.pauseVideo(); else player.playVideo(); } catch (e) { /* bỏ qua */ }
    }
    function tick() {
      if (closed || !ready || !player) return;
      try {
        var d = +player.getDuration() || v.len || 0, c = +player.getCurrentTime() || 0;
        if (d) { seek.max = Math.round(d); tm.textContent = mmss(c) + ' / ' + mmss(d); } else tm.textContent = mmss(c);
        if (!seeking) seek.value = Math.round(c);
        if (state === 1) { watched += 0.25; if (watched >= Math.min(PB.XT_WATCH, d || PB.XT_WATCH) - 0.3) reward(); }
      } catch (e) { /* bỏ qua */ }
    }
    x.onclick = close; done.onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
    shield.onclick = toggle; pp.onclick = toggle;
    again.onclick = function () { try { player.seekTo(0, true); player.playVideo(); } catch (e) { /* bỏ qua */ } };
    seek.onpointerdown = function () { seeking = true; }; seek.onpointerup = seek.onchange = function () { seeking = false; };
    seek.oninput = function () { try { player.seekTo(+seek.value, true); } catch (e) { /* bỏ qua */ } };
    fsb.onclick = function () {
      try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (wrap.requestFullscreen || wrap.webkitRequestFullscreen).call(wrap); } catch (e) { /* bỏ qua */ }
    };
    document.addEventListener('keydown', key, true);
    x.focus();

    PB.ytLoad().then(function (ok) {
      if (closed) return;
      if (!ok) { stage.innerHTML = ''; stage.appendChild(ytFallback(v)); return; }
      try {
        player = new window.YT.Player(slot, { videoId: v.id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, controls: 0, disablekb: 1, fs: 0 },
          events: {
            onReady: function () { ready = true; shield.querySelector('.pb-yt-say').textContent = 'Chạm để xem'; try { player.getDuration(); } catch (e) { /* bỏ qua */ } tick(); },
            onStateChange: function (e) {
              if (!e) return; state = e.data;
              if (state === 1) mode('play');
              else if (state === 2 || state === 5 || state === -1) mode('pause');
              else if (state === 0) { mode('end'); var d = 0; try { d = +player.getDuration() || 0; } catch (er) { /* bỏ qua */ } if (!d || d <= PB.XT_WATCH) reward(); }
            },
            onError: fail } });
      } catch (e) { fail(); return; }
      timer = setInterval(tick, 250);
      setTimeout(function () { if (!closed && !failed && !wrap.querySelector('iframe')) fail(); }, 8000);
    });
    return close;
  };
  /* Sau khi xem: nghe một từ trong bài, chạm tranh đúng (chạm sai không mất sao; sai 2 lần thì tranh đúng nháy). Chỉ dùng từ có tranh trong unit. */
  async function ytQuiz(ctx, v) {
    var all = PB.unit.words || [];
    var ws = (v.words || []).map(function (k) { return all.filter(function (w) { return w.w === k; })[0]; }).filter(Boolean);
    if (ws.length < 2) return;
    ws = PB.shuffle(ws).slice(0, 3);
    var area = el('div', 'pb-choices'), row = el('div', 'pb-row'), rep = el('button', 'pb-btn', '<b aria-hidden="true">🔊</b>Nghe'), target = null;
    ctx.play.innerHTML = '';
    row.appendChild(rep); ctx.play.append(el('p', 'pb-note', 'Nghe rồi chạm đúng tranh nhé'), area, row);
    rep.onclick = function () { if (target) PB.sayWord(target); };
    for (var r = 0; r < ws.length && ctx.alive(); r++) {
      target = ws[r]; var got = false, wr = 0, t = target;
      var oth = PB.pickOthers ? PB.pickOthers(t, all, 2) : []; if (oth.length < 2) oth = PB.shuffle(all.filter(function (w) { return w.w !== t.w; })).slice(0, 2);
      var opts = PB.shuffle([t].concat(oth));
      area.innerHTML = '';
      opts.forEach(function (o) {
        var b = el('button', 'pb-wc small', ''); b.setAttribute('aria-label', 'tranh'); b.appendChild(PB.actPic(o));
        b.onclick = function () {
          if (got) return;
          if (o.w === t.w) { got = true; b.classList.add('right'); PB.sfx.ok(); PB.confetti(ctx.play); }
          else { wr++; b.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b.classList.remove('wob'); }, 500); if (wr >= 2) area.children[opts.indexOf(t)].classList.add('hint'); }
        };
        area.appendChild(b);
      });
      PB.sayWord(t);
      await until(ctx, function () { return got; });
      await PB.wait(600);
    }
  }
  /* Hội thoại: Leo nói câu mẫu, bé nói theo (không chấm đúng sai; máy chỉ đo có tiếng hay không). */
  async function ytSay(ctx, v) {
    var L = v.say || []; if (!L.length) return;
    var bub = el('div', 'pb-bubble'), mic = el('p', 'pb-note', '');
    ctx.play.innerHTML = ''; ctx.play.append(el('p', 'pb-note', 'Nghe Leo nói, rồi con nói theo nhé'), bub, mic);
    for (var i = 0; i < L.length && ctx.alive(); i++) {
      bub.textContent = L[i];
      await PB.speak(L[i]); if (!ctx.alive()) return;
      mic.textContent = '🎤 Con nói nhé';
      await PB.record(3200); if (!ctx.alive()) return;
      mic.textContent = ''; await PB.wait(300);
    }
  }
  S.yt = async function (ctx, st) {
    var v = st.video;
    if (!v) {  /* chưa chọn bài: ô trống như bản đầu */
      var card = el('div', 'pb-slotcard', '<div class="pb-act big"><i></i><small>YouTube · slot trống</small></div>');
      var b0 = el('button', 'pb-btn', '<b aria-hidden="true">▶</b>Tiếp'); b0.onclick = function () { ctx.next(); };
      ctx.play.append(card, el('p', 'pb-note', '🎵'), b0); return;
    }
    if (v.kind === 'menu') {  /* ngày 60: bé chọn một bài trong các bài đã xem */
      ctx.play.append(el('p', 'pb-note', 'Con chọn một bài con thích nhé'));
      var grid = el('div', 'pb-choices'), pick = await new Promise(function (res) {
        (v.menuTitles || []).forEach(function (m) {
          var bb2 = el('button', 'pb-btn', '<b aria-hidden="true">' + (m.kind === 'story' ? '🎞️' : '🎵') + '</b>' + PB.esc(m.title));
          bb2.onclick = function () { res(m); }; grid.appendChild(bb2);
        });
        ctx.play.appendChild(grid);
      });
      if (!ctx.alive()) return;
      PB.saveProgress({ game: 'ytpick:' + pick.id, day: ctx.day });
      v = { id: pick.id, title: pick.title, channel: pick.channel, len: pick.len, kind: pick.kind, words: [], say: [], after: [] };
      ctx.play.innerHTML = '';
    }
    var stage = el('div', 'pb-ytstage'), done = el('button', 'pb-btn primary', '<b aria-hidden="true">✔</b>Xem xong');
    ctx.play.append(stage, done);
    ytMount(ctx, stage, v, function () { done.classList.add('hint'); });
    await new Promise(function (res) { done.onclick = res; });
    if (!ctx.alive()) return;
    ctx.play.innerHTML = '';
    var after = v.after || [];
    if (after.indexOf('nghe-chạm') >= 0) await ytQuiz(ctx, v);
    if (!ctx.alive()) return;
    if (after.indexOf('nói-theo') >= 0) await ytSay(ctx, v);
    if (!ctx.alive()) return;
    PB.saveProgress({ game: 'yt:' + v.id, day: ctx.day });
    ctx.next();
  };
  S.later = async function (ctx, st) {
    var card = el('div', 'pb-slotcard', '<div class="pb-act big"><i></i><small>' + PB.esc(st.label || 'chưa có ở bản mẫu') + '</small></div>');
    var b = el('button', 'pb-btn', '<b aria-hidden="true">▶</b>Tiếp'); b.onclick = function () { ctx.next(); };
    ctx.play.append(card, el('p', 'pb-note', st.note || ''), b);
  };

  /* ---------- chạy một ngày ---------- */
  PB.runDay = function (host, dayNo, opts) {
    opts = opts || {};
    var d = PB.unit.days[dayNo], steps = d.steps || [], k = Math.max(0, Math.min((opts.from | 0), (d.steps || []).length - 1));
    PB.dayProgress = []; PB.dayWeak = []; PB.huouN = 0;
    function go() {
      if (k >= steps.length) { return finish(); }
      var st = steps[k];
      var next = function () { k++; go(); };
      if (opts.onStep) { try { opts.onStep(k, st, steps.length); } catch (e) { /* vỏ giao diện không được làm hỏng bước */ } }
      if (st.t === 'game') {
        PB.stopAudio(); PB.newRun(); host.dataset.step = 'game:' + st.game;
        var g = el('div'); host.innerHTML = ''; host.appendChild(g);
        PB.start(g, st.game, { day: dayNo, onExit: next });
        return;
      }
      var ctx = PB.stepFrame(host, st, k, steps.length, next, dayNo);
      host.dataset.step = st.t + (st.mode ? ':' + st.mode + (st.part ? st.part : '') : '');
      var fn = S[st.t];
      if (!fn) { ctx.play.textContent = '…'; return; }
      Promise.resolve(fn(ctx, st)).catch(function (e) { ctx.play.textContent = 'Có lỗi nhỏ. Con bấm Tiếp nhé.'; ctx.next(); });
    }
    function finish() {
      PB.stopAudio(); host.innerHTML = '';
      var stage = el('section', 'pb-stage'); var play = el('div', 'pb-play');
      var e = el('div', 'pb-end'); e.innerHTML = '<div class="pb-star" aria-hidden="true">⭐</div><div class="pb-endt">Ngày ' + dayNo + '</div>';
      var row = el('div', 'pb-row'); var ok = el('button', 'pb-btn primary', '<b aria-hidden="true">✔</b>Xong'); ok.onclick = function () { if (opts.onExit) opts.onExit(); };
      row.appendChild(ok); e.appendChild(row);
      if (PB.dayWeak && PB.dayWeak.length) e.appendChild(el('p', 'pb-note weak', 'Bố mẹ: máy chưa nghe thấy tiếng ở: ' + PB.esc(PB.dayWeak.join(' · ')) + '. Hôm khác cho bé nói lại nhé.'));
      play.appendChild(e); stage.appendChild(play); host.appendChild(stage);
      PB.confetti(play); PB.sfx.ok(); PB.saveProgress({ game: 'day', day: dayNo });
    }
    go();
  };
})();
