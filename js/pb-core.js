/* Pre B · web nhà · lõi dùng chung (script cổ điển, nạp bằng loadClassicScriptsSequential).
   Cung cấp: tiện ích DOM, âm thanh (file thật nếu có, không thì giọng máy), khung màn chơi,
   ô mẫu xám, thẻ từ có tranh hành động, ghi tiến độ không chấm điểm. */
(function () {
  'use strict';
  var PB = (window.PB = window.PB || {});
  PB.games = PB.games || {};
  PB.mediaBase = PB.mediaBase == null ? '/media/' : PB.mediaBase;

  /* ---------- tiện ích ---------- */
  PB.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  PB.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  PB.shuffle = function (a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  PB.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  PB.mediaUrl = function (p) { return /^(data:|https?:|blob:)/.test(p) ? p : PB.mediaBase + p; };
  /* Ảnh lỗi mạng (tester báo «web lag, không hiện ảnh»): thử tải lại tối đa 2 lần; tải trước ảnh của bước sắp chơi. */
  PB.retryImg = function (im) {
    var n = 0, src = im.src;
    im.addEventListener('error', function () { if (n++ < 2) setTimeout(function () { im.src = src + (src.indexOf('?') < 0 ? '?' : '&') + 'r=' + n; }, 500 * n); });
    return im;
  };
  PB.preload = function (list) { (list || []).forEach(function (s) { if (!s) return; try { var i = new Image(); i.src = PB.mediaUrl(s); } catch (e) { /* bỏ qua */ } }); };
  PB.reduced = function () {
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  };

  /* ---------- âm thanh ---------- */
  var actx = null;
  function tone(f, d, type, v) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = f; g.gain.value = v == null ? 0.08 : v;
      o.connect(g); g.connect(actx.destination); o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (d || 0.12));
      o.stop(actx.currentTime + (d || 0.12));
    } catch (e) { /* trình duyệt chưa cho phát tiếng */ }
  }
  PB.tone = tone;
  PB.sfx = {
    ok: function () { tone(660, 0.1); setTimeout(function () { tone(880, 0.16); }, 90); },
    no: function () { tone(220, 0.2, 'triangle'); },
    pop: function () { tone(520, 0.07, 'square', 0.05); }
  };

  var voice = null, viVoice = null, curAudio = null;
  function pickVoice() {
    try {
      var vs = speechSynthesis.getVoices();
      voice = vs.find(function (v) { return /en[-_]US/i.test(v.lang); }) || vs.find(function (v) { return /^en/i.test(v.lang); }) || null;
      viVoice = vs.find(function (v) { return /^vi/i.test(v.lang); }) || null;
    } catch (e) { /* không có giọng máy */ }
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  PB.stopAudio = function () {
    try { speechSynthesis.cancel(); } catch (e) { /* bỏ qua */ }
    try { if (curAudio) { curAudio.pause(); curAudio = null; } } catch (e) { /* bỏ qua */ }
  };
  /* Đọc một câu bằng giọng máy (tốc độ 0,85 cho bé). Luôn trả về khi xong hoặc sau 3,5 giây. */
  PB.speakTTS = function (text, o) {
    return new Promise(function (res) {
      if (!('speechSynthesis' in window)) { setTimeout(res, 700); return; }
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        o = o || {};
        if (o.lang === 'vi-VN') { u.lang = 'vi-VN'; if (viVoice) u.voice = viVoice; } else { u.lang = 'en-US'; if (voice) u.voice = voice; }
        u.rate = o.rate || PB.rate || 0.85; u.pitch = o.pitch || 1.1; u.volume = o.volume == null ? 1 : o.volume;
        u.onend = res; u.onerror = res;
        setTimeout(res, 3500);
        speechSynthesis.speak(u);
      } catch (e) { setTimeout(res, 700); }
    });
  };

  /* Đọc một câu: ưu tiên file thu của chương trình (unit.audio, khi audioReady), từng đoạn cách nhau bởi ! ? .
     Thiếu file ở bất kỳ đoạn nào thì cả câu dùng giọng máy, để không lẫn hai giọng trong một câu. */
  /* sửa câu hỏi sinh từ mẫu cho đúng ngữ pháp: at the door/window, in the bath, at home; Where are your ears/eyes/hands/feet */
  PB.fixQ = function (t) { return String(t).replace(/\bon the (door|window)\b/g, 'at the $1').replace(/\bon the bath\b/g, 'in the bath').replace(/\bon the home\b/g, 'at home').replace(/Where's your (eyes|ears|hands|feet)\b/g, 'Where are your $1'); };
  function normKey(t) { return String(t).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function playFile(url) {
    return new Promise(function (res) {
      var done = false; function fin(ok) { if (!done) { done = true; res(ok); } }
      try {
        var a = new Audio(url); curAudio = a;
        a.onended = function () { fin(true); }; a.onerror = function () { fin(false); };
        setTimeout(function () { fin(false); }, 6000);
        a.play().catch(function () { fin(false); });
      } catch (e) { fin(false); }
    });
  }
  PB.playFile = playFile;
  PB.setCurAudio = function (a) { curAudio = a; };
  PB.speak = function (text, o) {
    var map = PB.unit && PB.unit.audioReady && PB.unit.audio;
    if (map) {
      var segs = String(text).split(/(?<=[!?.])\s+/).map(normKey).filter(Boolean);
      var urls = segs.map(function (k) { return map[k] ? PB.mediaUrl(map[k]) : null; });
      if (segs.length && urls.every(Boolean)) {
        var myRun = PB.run;
        return urls.reduce(function (p, u) {
          return p.then(function (ok) { return (ok === false || myRun !== PB.run) ? ok : playFile(u); });
        }, Promise.resolve(true)).then(function (ok) { return ok === false ? PB.speakTTS(text, o) : undefined; });
      }
    }
    return PB.speakTTS(text, o);
  };
  /* Câu điền chỗ trống: full = câu gốc đầy đủ, blanked = câu có "…" thay từ bị che.
     Có đoạn giọng thật đã cắt (PB.unit.cloze[khoá câu gốc] = {pre, post}) thì phát: trước, tiếng ting, sau. Thiếu hoặc lỗi thì giọng máy đọc cả câu có chỗ trống. */
  PB.speakCloze = function (full, blanked) {
    var map = PB.unit && PB.unit.cloze, ent = map && map[normKey(full)];
    if (!ent || !(ent.pre || ent.post)) return PB.speakTTS(blanked);
    var seq = [ent.pre, 'pre-b/o/clips/ting_cloze.mp3', ent.post].filter(Boolean), myRun = PB.run;
    return seq.reduce(function (p, f) {
      return p.then(function (ok) { return (ok === false || myRun !== PB.run) ? ok : playFile(PB.mediaUrl(f)); });
    }, Promise.resolve(true)).then(function (ok) { return ok === false ? PB.speakTTS(blanked) : undefined; });
  };
  /* Nạp API khung YouTube một lần. Trả true khi dùng được; false khi bị chặn (khung xem trước của Claude chặn script ngoài) hoặc quá 5 giây. */
  var ytApi = null;
  PB.ytLoad = function () {
    if (window.YT && window.YT.Player) return Promise.resolve(true);
    if (ytApi) return ytApi;
    ytApi = new Promise(function (res) {
      var done = false, prev = window.onYouTubeIframeAPIReady;
      function fin(ok) { if (!done) { done = true; res(ok); } }
      window.onYouTubeIframeAPIReady = function () { if (typeof prev === 'function') { try { prev(); } catch (e) { /* bỏ qua */ } } fin(true); };
      try {
        var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api';
        sc.onerror = function () { fin(false); };
        document.head.appendChild(sc);
      } catch (e) { fin(false); }
      setTimeout(function () { fin(!!(window.YT && window.YT.Player)); }, 5000);
    }).then(function (ok) { if (!ok) ytApi = null; return ok; });
    return ytApi;
  };
  /* Đọc một từ: dùng file âm của chương trình khi đã có (audioReady), không thì giọng máy. */
  PB.sayWord = function (w, suffix) {
    var text = (w.w || w) + (suffix == null ? '!' : suffix);
    if (PB.unit && PB.unit.audioReady && w.snd && !suffix) {
      return new Promise(function (res) {
        try {
          var a = new Audio(PB.mediaUrl(w.snd)); curAudio = a;
          a.onended = res; a.onerror = function () { PB.speakTTS(text).then(res); };
          a.play().catch(function () { PB.speakTTS(text).then(res); });
        } catch (e) { PB.speakTTS(text).then(res); }
      });
    }
    return PB.speak(text);
  };
  PB.sayText = function (t) { return PB.speak(t); };

  /* ---------- pháo giấy ---------- */
  PB.confetti = function (host) {
    if (PB.reduced()) return;
    var em = ['⭐', '🎈', '✨', '🎉'];
    for (var i = 0; i < 12; i++) {
      var s = PB.el('span', 'pb-conf', em[i % 4]);
      s.style.left = (8 + Math.random() * 84) + '%';
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      host.appendChild(s);
      (function (x) { setTimeout(function () { x.remove(); }, 1700); })(s);
    }
  };

  /* ---------- thẻ từ: màu + chữ dưới hình + tranh hành động (ô giả có mã) ---------- */
  PB.swatch = function (w, cls) {
    var s = PB.el('span', 'pb-sw ' + (cls || ''));
    s.style.background = w.hex;
    return s;
  };
  PB.actPic = function (w) {
    var d = PB.el('div', 'pb-act');
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', 'tranh hành động ' + w.w);
    if (PB.unit && PB.unit.actReady && w.act) {
      var img = PB.el('img'); img.src = PB.mediaUrl(w.act); img.alt = ''; d.appendChild(img);
    } else {
      d.innerHTML = '<i></i><small>' + PB.esc(w.actCode) + '</small>';
    }
    return d;
  };
  PB.flash = function (w) {
    var c = PB.el('div', 'pb-flash');
    c.append(PB.swatch(w, 'mid'), PB.actPic(w), PB.el('b', null, PB.esc(w.w)));
    return c;
  };

  /* ---------- ghi tiến độ: chỉ ghi đã chơi xong, không chấm điểm ---------- */
  PB.saveProgress = function (info) {
    var unit = PB.unit ? PB.unit.unit : '?';
    var rec = { unit: unit, game: info.game, day: info.day || 0, at: new Date().toISOString() };
    try {
      var k = 'pb_progress_' + unit;
      var a = JSON.parse(localStorage.getItem(k) || '[]');
      a.push(rec); localStorage.setItem(k, JSON.stringify(a.slice(-200)));
    } catch (e) { /* bộ nhớ trình duyệt bị chặn: bỏ qua */ }
    /* Nối vào hàm lưu tiến độ có sẵn của apiClient (SaveLessonProgressRequest). */
    try {
      var api = window.KidsApi || window.kidsApi;
      if (api && typeof api.saveLessonProgress === 'function' && rec.day >= 1) {
        api.saveLessonProgress({
          scope: 'tu_hoc', level: 'pre_b', day: rec.day, round: 0, points: 0, completed: true,
          extraState: { preB: { unit: unit, game: info.game } }
        }).catch(function () { /* mất mạng: lần sau ghi lại */ });
      }
    } catch (e) { /* bỏ qua */ }
  };

  /* ---------- khung một màn chơi ---------- */
  PB.run = 0;
  /* Nút «Nghe lại» ở thanh dưới: mỗi bước đăng ký hàm nghe lại bằng PB.setReplay; sang bước mới thì tự xoá. */
  PB.replayFn = null; PB.replayBtn = null;
  PB.setReplay = function (fn) { PB.replayFn = fn || null; if (PB.replayBtn) PB.replayBtn.hidden = !PB.replayFn; };
  PB.newRun = function () { PB.run++; PB.stopAudio(); PB.setReplay(null); return PB.run; };

  PB.ctx = function (host, gameId, opts) {
    opts = opts || {};
    var g = PB.unit.games[gameId];
    var id = PB.newRun();
    host.innerHTML = '';
    var stage = PB.el('section', 'pb-stage pb-' + gameId);
    stage.setAttribute('aria-label', g.name);
    var top = PB.el('div', 'pb-top');
    var chips = PB.el('div', 'pb-chips');
    g.chips.forEach(function (c) { chips.appendChild(PB.el('span', 'pb-chip', '<b aria-hidden="true">' + c[0] + '</b>' + PB.esc(c[1]))); });
    var dots = PB.el('div', 'pb-dots');
    top.append(chips, dots);
    var play = PB.el('div', 'pb-play');
    var foot = PB.el('div', 'pb-foot', '<span class="pb-parent">' + PB.esc(g.parent) + '</span>');
    stage.append(top, play, foot);
    host.appendChild(stage);

    var ctx = {
      id: id, g: g, gameId: gameId, play: play, stage: stage, day: opts.day || 0,
      alive: function () { return id === PB.run; },
      /* total chấm tròn; chấm đầu là bài mẫu (xám), các chấm sau sáng dần khi bé làm xong */
      setDots: function (n) {
        dots.innerHTML = '';
        for (var i = 0; i < n; i++) dots.appendChild(PB.el('i', i === 0 ? 'ds' : ''));
      },
      markDots: function (k) {
        for (var i = 1; i < dots.children.length; i++) dots.children[i].classList.toggle('on', i <= k);
      },
      /* Lệnh mở đầu mỗi trò: Look! Listen! (nghi thức ngày web) */
      intro: function () {
        var o = PB.el('div', 'pb-intro', '<span>👀</span><span>👂</span>');
        play.appendChild(o);
        return PB.speak('Look! Listen!').then(function () { o.remove(); });
      },
      finish: function (title, sub) {
        PB.stopAudio();
        play.innerHTML = '';
        var d = PB.el('div', 'pb-end');
        d.innerHTML = '<div class="pb-star" aria-hidden="true">⭐</div><div class="pb-endt">' + PB.esc(title) + '</div><p>' + PB.esc(sub || '') + '</p>';
        var row = PB.el('div', 'pb-row');
        var again = PB.el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>Chơi lại');
        again.onclick = function () { PB.start(host, gameId, opts); };
        var done = PB.el('button', 'pb-btn', '<b aria-hidden="true">✔</b>Xong');
        done.onclick = function () { if (opts.onExit) opts.onExit(); };
        row.append(again, done);
        d.appendChild(row);
        play.appendChild(d);
        PB.confetti(play); PB.sfx.ok();
        PB.saveProgress({ game: gameId, day: opts.day });
      }
    };
    return ctx;
  };

  PB.start = function (host, gameId, opts) {
    var ctx = PB.ctx(host, gameId, opts);
    var fn = PB.games[gameId];
    if (!fn) { ctx.play.textContent = 'Chưa có trò này.'; return; }
    fn(ctx);
  };

  /* ---------- kéo thả (chuột, cảm ứng, bút) ---------- */
  PB.makeDrag = function (pot, onDrop, onTap) {
    pot.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var r = pot.getBoundingClientRect(), ghost = pot.cloneNode(true);
      ghost.classList.add('pb-ghost'); ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
      var mv = function (x, y) { ghost.style.left = (x - r.width / 2) + 'px'; ghost.style.top = (y - r.height / 2) + 'px'; };
      document.body.appendChild(ghost); mv(e.clientX, e.clientY);
      var moved = false, sx = e.clientX, sy = e.clientY;
      var onmove = function (ev) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) moved = true; mv(ev.clientX, ev.clientY); };
      var onup = function (ev) {
        window.removeEventListener('pointermove', onmove); window.removeEventListener('pointerup', onup);
        ghost.remove();
        if (moved) onDrop(ev.clientX, ev.clientY); else onTap();
      };
      window.addEventListener('pointermove', onmove); window.addEventListener('pointerup', onup);
    });
  };
})();
