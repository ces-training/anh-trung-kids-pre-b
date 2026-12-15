/* Pre B · web nhà · một ngày web (khoảng 12 phút) cho mọi unit, đọc từ ngày trong dữ liệu (PBD.units.<U>.days[n].steps).
   Các bước: hi, thetu, bb (nghe và chạm, đoán trang sau, điền từ, nói theo, kể), truyen (khung 1–3 lần), hoidap, am,
   game, reader (tuần trước), oxv (ôn xoay vòng), magic, market, interview, show, yt, bye.
   Mỗi bước: tranh + một từ, chữ tiếng Anh dưới tranh sáng theo giọng, chạm sai không trừ điểm, mic không chấm.
   Cần pb-core.js, pb-day.js (PB.playLine, PB.micTurn, PB.stepFrame) và pbg-games.js. */
(function () {
  'use strict';
  var PB = window.PB, el = PB.el, wait = PB.wait, shuffle = PB.shuffle, S = {};
  var WHO = { bong: 'Bông', leo: 'Leo', huou: 'Cô Hươu', anna: 'Anna', vu: 'Vũ', all: 'Cả lớp', puppy: 'Puppy', me2: 'Mẹ', ong: 'Ông', ba: 'Bà' };
  PB.WHO = WHO;

  /* ---------- tiện ích ---------- */
  function lineBox(l) { return el('div', 'pbg-ln', '<span class="who ' + l.who + '">' + (WHO[l.who] || '') + '</span> ' + PB.esc(l.text)); }
  function area(ctx) { var a = el('div', 'pbg-micarea'); ctx.play.appendChild(a); return a; }
  function spoken(t) { return String(t).split(' / ')[0].replace(/_+/g, 'Bông').replace(/\s+\.\.\.\s*$/, ''); }
  async function hl(l, box) { box && box.classList.add('now'); await PB.playLine(l); box && box.classList.remove('now'); }
  function img(src, cls) { var i = el('img', cls); i.src = PB.mediaUrl(src); i.alt = ''; return i; }
  function wordCard(w, big) { w = PB.W(w); var c = el('button', 'pbg-card' + (big ? ' big' : '')); c.type = 'button'; c.append(PB.actPic(w), el('b', 'word', PB.esc(w.w))); c.onclick = function () { PB.sayWord(w); }; return c; }
  /* chọn một trong vài ô: đúng thì trả lời xong, sai thì lắc, đọc lại, không chặn */
  function touchPick(ctx, host, nodes, right, replay) {
    return new Promise(function (res) {
      var row = el('div', 'pbg-area'); row.dataset.n = nodes.length; host.appendChild(row); var done = false;
      nodes.forEach(function (n, i) {
        n.onclick = function () {
          if (done || !ctx.alive()) return;
          if (i === right) { done = true; n.classList.add('right'); PB.sfx.ok(); PB.confetti(ctx.play); res(row); }
          else { n.classList.add('wob'); PB.sfx.no(); setTimeout(function () { n.classList.remove('wob'); }, 500); replay && replay(); }
        };
        row.appendChild(n);
      });
    });
  }
  function otherWords(ws, target, k) { return shuffle(ws.filter(function (x) { return x.w !== target.w; })).slice(0, k); }
  function pageView(p, hideText) {
    var wrap = el('div', 'pbg-bb'), tx = el('div', 'pbg-bbtx'), boxes = p.lines.map(function (l) { var b = lineBox(l); if (hideText) b.classList.add('hid'); tx.appendChild(b); return b; });
    wrap.append(img(p.img, 'pbg-bbimg'), tx); return { wrap: wrap, boxes: boxes };
  }
  function thumbs(srcs) { return srcs.map(function (s, i) { var b = el('button', 'pbg-opt thumb'); b.type = 'button'; b.setAttribute('aria-label', 'trang ' + (i + 1)); b.appendChild(img(s)); return b; }); }

  /* ---------- chào đầu ngày và tạm biệt ---------- */
  S.hi = async function (ctx, st) {
    var w = PB.W(st.w || 'hi'), c = wordCard(w, true), a = area(ctx); ctx.play.appendChild(c);
    /* Ngày đầu của unit: Cô Hươu nói lời giới thiệu bài (giọng Việt) một lần, chữ hiện sẵn, bé chạm 🔊 để nghe lại. */
    var g = PB.gtb && PB.gtb[PB.unit.unit], first = Math.min.apply(null, Object.keys(PB.unit.days).map(Number));
    if (g && ctx.day === first) {
      var gl = { text: g.text, who: 'huou', lang: 'vi' };
      var box = el('div', 'pb-bubble huou pbg-gtb', '🦌 <span lang="vi">' + PB.esc(g.text) + '</span>');
      var ear = el('button', 'pb-btn', '<b aria-hidden="true">🔊</b>'); ear.type = 'button'; ear.setAttribute('aria-label', 'Nghe lại lời giới thiệu bài');
      ear.onclick = function () { PB.playLine(gl); }; box.appendChild(ear); ctx.play.insertBefore(box, c);
      await PB.playLine(gl); if (!ctx.alive()) return; await wait(300); if (!ctx.alive()) return;
    }
    await PB.playLine({ text: st.say || 'Hi!', who: 'bong' }); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return; ctx.next();
  };
  S.greet = async function (ctx, st) {
    var ws = PB.WS(st.words), a = area(ctx), c = el('div', 'pbg-hold'); ctx.play.insertBefore(c, a);
    for (var i = 0; i < ws.length; i++) {
      c.innerHTML = ''; c.appendChild(wordCard(ws[i], true)); await PB.sayWord(ws[i]); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
    }
    ctx.next();
  };

  /* ---------- thẻ từ ---------- */
  S.thetu = async function (ctx, st) {
    var ws = PB.WS(st.words), quick = st.quick || ws.length > 9, hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < ws.length; i++) {
      hold.innerHTML = ''; hold.appendChild(wordCard(ws[i], true)); await PB.sayWord(ws[i]); if (!ctx.alive()) return;
      if (!quick) await PB.micTurn(ctx, a); else await wait(500); if (!ctx.alive()) return;
    }
    ctx.next();
  };
  S.oxv = async function (ctx, st) {   /* ôn xoay vòng: thẻ nhanh các từ cũ, rồi vài câu hỏi đáp */
    var ws = PB.WS(st.words), hold = el('div', 'pbg-hold'); ctx.play.appendChild(hold);
    for (var i = 0; i < ws.length; i++) { hold.innerHTML = ''; hold.appendChild(wordCard(ws[i], true)); await PB.sayWord(ws[i]); if (!ctx.alive()) return; await wait(450); }
    hold.remove(); await turns(ctx, st.qs || []); if (ctx.alive()) ctx.next();
  };

  /* ---------- hỏi đáp (dùng chung cho hoidap, oxv, magic, interview) ---------- */
  async function turns(ctx, qs, magic) {
    var hold = el('div', 'pbg-hold'), bub = el('div', 'pb-bubble'), a = area(ctx); ctx.play.insertBefore(bub, a); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i]; hold.innerHTML = ''; if (q.w) hold.appendChild(wordCard(q.w, true));
      if (q.q) { bub.textContent = 'Leo: ' + q.q; await PB.playLine({ text: spoken(q.q), who: 'leo' }); if (!ctx.alive()) return; }
      bub.textContent = (q.q ? 'Con nói: ' : 'Con nói: ') + q.a.split(' / ')[0]; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
      if (magic) { var sp = el('div', 'pbg-sparkle', '✨'); hold.appendChild(sp); PB.sfx.ok(); PB.confetti(ctx.play); }
      bub.textContent = 'Bông: ' + q.a.split(' / ')[0]; await PB.playLine({ text: spoken(q.a), who: 'bong' }); if (!ctx.alive()) return; await wait(300);
    }
    bub.remove();
  }
  S.hoidap = async function (ctx, st) { await turns(ctx, st.qs || []); if (ctx.alive()) ctx.next(); };
  S.magic = async function (ctx, st) { await turns(ctx, st.qs || [], true); if (ctx.alive()) ctx.next(); };
  S.interview = async function (ctx, st) {
    var qs = st.qs || [], hold = el('div', 'pbg-hold'), bub = el('div', 'pb-bubble'), a = area(ctx); ctx.play.insertBefore(bub, a); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < qs.length; i++) {
      hold.innerHTML = ''; var q = qs[i]; bub.textContent = 'Leo: ' + (q.q || q.a.split(' / ')[0]) + '  (' + (i + 1) + '/' + qs.length + ')';
      await PB.playLine({ text: spoken(q.q || q.a), who: 'leo' }); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
    }
    ctx.next('Xong phỏng vấn');
  };

  /* ---------- big book ---------- */
  S.bb = async function (ctx, st) {
    var ps = st.pages || [], book = st.book && st.book.length ? st.book : ps, pool = st.pool || [], bk = st.bk, hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    if (!book.length) { ctx.next(); return; }
    async function playPage(p, v, quick) { for (var i = 0; i < p.lines.length; i++) { await hl(p.lines[i], v.boxes[i]); if (!ctx.alive()) return false; if (!quick) await wait(150); } return true; }
    async function showPage(p, hide) { hold.innerHTML = ''; var v = pageView(p, hide); hold.appendChild(v.wrap); return v; }
    function imgOpts(correctImg, extra) {
      var others = shuffle(pool.filter(function (x) { return x !== correctImg; })).slice(0, extra || 2), all = shuffle([correctImg].concat(others)); return { srcs: all, right: all.indexOf(correctImg) };
    }
    if (bk === 'listen_touch' || bk === 'listen_all') {
      for (var i = 0; i < book.length; i++) { var v = await showPage(book[i]); if (!(await playPage(book[i], v, bk === 'listen_all'))) return; }
    }
    if (bk === 'listen_touch') {
      for (var j = 0; j < ps.length; j++) {
        hold.innerHTML = ''; var line = ps[j].lines[ps[j].lines.length - 1], o = imgOpts(ps[j].img), nodes = thumbs(o.srcs), bub = el('div', 'pb-bubble', PB.esc(line.text)); hold.appendChild(bub);
        var rep = function (l) { return function () { PB.playLine(l); }; }(line); PB.playLine(line);
        var row = await touchPick(ctx, hold, nodes, o.right, rep); if (!ctx.alive()) return; await wait(500); row.remove();
      }
    } else if (bk === 'predict') {
      for (var k = 0; k < ps.length; k++) {
        var idx = book.map(function (x) { return x.img; }).indexOf(ps[k].img), nx = book[Math.min(idx + 1, book.length - 1)];
        var v2 = await showPage(ps[k]); if (!(await playPage(ps[k], v2))) return;
        var o2 = imgOpts(nx.img), bub2 = el('div', 'pb-bubble', '❓'); hold.appendChild(bub2);
        var row2 = await touchPick(ctx, hold, thumbs(o2.srcs), o2.right, null); if (!ctx.alive()) return; await playPage(nx, pageView(nx).wrap && { boxes: [] }, true); await wait(300); row2.remove(); bub2.remove();
      }
    } else if (bk === 'cloze') {
      var uw = PB.WS(PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act; });
      for (var m = 0; m < ps.length; m++) {
        var pg = ps[m], ln = pg.lines[pg.lines.length - 1], hit = uw.filter(function (x) { return new RegExp('\\b' + x.w + '\\b', 'i').test(ln.text); }).sort(function (x, y) { return y.w.length - x.w.length; })[0];
        var v3 = await showPage(pg); if (!hit) { await playPage(pg, v3); continue; }
        var txt = ln.text.replace(new RegExp('\\b' + hit.w + '\\b', 'i'), '___'); v3.boxes[v3.boxes.length - 1].lastChild.textContent = ' ' + txt;
        await PB.speakCloze(ln.text, txt.replace('___', '…')); if (!ctx.alive()) return;
        var opts = shuffle([hit].concat(otherWords(uw, hit, 2))), nodes3 = opts.map(function (w) { return wordCard(w); });
        nodes3.forEach(function (n) { n.onclick = null; });
        var row3 = await touchPick(ctx, hold, nodes3, opts.indexOf(hit), function () { PB.speakCloze(ln.text, txt.replace('___', '…')); }); if (!ctx.alive()) return;
        v3.boxes[v3.boxes.length - 1].lastChild.textContent = ' ' + ln.text; await PB.playLine(ln); await wait(300); row3.remove();
      }
    } else if (bk === 'say' || bk === 'retell') {
      for (var n = 0; n < ps.length; n++) { var v4 = await showPage(ps[n]); if (!(await playPage(ps[n], v4))) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return; }
    } else if (bk === 'tell') {
      for (var t = 0; t < book.length; t++) {
        var v5 = await showPage(book[t], true), first = book[t].lines[0]; v5.boxes[0].classList.remove('hid'); await hl(first, v5.boxes[0]); if (!ctx.alive()) return;
        await PB.micTurn(ctx, a); if (!ctx.alive()) return; v5.boxes.forEach(function (b) { b.classList.remove('hid'); });
        for (var r = 1; r < book[t].lines.length; r++) { await hl(book[t].lines[r], v5.boxes[r]); if (!ctx.alive()) return; }
      }
    }
    ctx.next();
  };

  /* ---------- truyện khung ---------- */
  S.truyen = async function (ctx, st) {
    var ls = (PB.unit.story && PB.unit.story.lines) || [], words = PB.WS(PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act; }), hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    if (!ls.length) { ctx.next(); return; }
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i], w = PB.W(l.pic), box = lineBox(l); hold.innerHTML = ''; hold.append(PB.actPic(w), box);
      if (st.sm === 'touch') {
        PB.playLine(l); var right = PB.W(l.pic), opts = shuffle([right].concat(otherWords(words, right, 2))), nodes = opts.map(function (x) { var b = el('button', 'pbg-opt'); b.type = 'button'; b.setAttribute('aria-label', x.w); b.appendChild(PB.actPic(x)); return b; });
        hold.firstChild.remove(); var row = await touchPick(ctx, hold, nodes, opts.indexOf(right), function () { PB.playLine(l); }); if (!ctx.alive()) return; await wait(400); row.remove();
      } else if (st.sm === 'repeat') {
        await hl(l, box); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
      } else {   /* tell: con kể theo tranh, rồi nghe câu mẫu */
        box.classList.add('hid'); await PB.micTurn(ctx, a); if (!ctx.alive()) return; box.classList.remove('hid'); await hl(l, box); if (!ctx.alive()) return;
      }
    }
    ctx.next();
  };

  /* ---------- sân âm ---------- */
  S.am = async function (ctx, st) {
    var C = PBD.common, hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < (st.units || []).length; i++) {
      var u = st.units[i], L = C.sound[u]; if (!L) continue;
      var ws = PB.WS(Object.keys(C.wt).filter(function (w) { return C.wt[w].unit === u && w.charAt(0) === L; })).filter(function (x) { return x.act; }); if (!ws.length) continue;
      hold.innerHTML = ''; var letter = el('div', 'pbg-letter', L.toUpperCase() + ' ' + L), row = el('div', 'pbg-area'); ws.slice(0, 3).forEach(function (w) { row.appendChild(wordCard(w)); }); hold.append(letter, row);
      for (var k = 0; k < Math.min(ws.length, 2); k++) { await PB.sayWord(ws[k]); if (!ctx.alive()) return; await wait(250); }
      if (st.sm === 'pick' || st.sm === 'match') {
        hold.innerHTML = ''; var all = PB.WS(PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act && x.w.charAt(0) !== L; }), good = ws[0];
        var opts = shuffle([good].concat(shuffle(all).slice(0, 2))), nodes = opts.map(function (x) { var b = el('button', 'pbg-opt'); b.type = 'button'; b.setAttribute('aria-label', x.w); b.appendChild(PB.actPic(x)); b.appendChild(el('small', null, PB.esc(x.w))); return b; });
        hold.appendChild(el('div', 'pbg-letter', L.toUpperCase() + ' ' + L)); var r = await touchPick(ctx, hold, nodes, opts.indexOf(good), function () { PB.sayWord(good); }); await PB.sayWord(good); r.remove();
      }
      await PB.micTurn(ctx, a); if (!ctx.alive()) return;
    }
    ctx.next();
  };

  /* ---------- reader tuần trước ---------- */
  S.reader = async function (ctx, st) {
    var fr = st.frames || [], pool = st.pool || [], hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    if (!fr.length) { ctx.next(); return; }
    for (var i = 0; i < fr.length; i++) {
      var f = fr[i], line = { text: f.text, clip: f.clip, who: 'bong' }; hold.innerHTML = '';
      if (st.sm === 'touch') {
        var others = shuffle(pool.filter(function (x) { return x !== f.img; })).slice(0, 2), srcs = shuffle([f.img].concat(others)); PB.playLine(line);
        var row = await touchPick(ctx, hold, thumbs(srcs), srcs.indexOf(f.img), function () { PB.playLine(line); }); if (!ctx.alive()) return; await wait(300); row.remove();
      } else {
        var box = lineBox(line); box.classList.add('hid'); hold.append(img(f.img, 'pbg-bbimg'), box); await PB.micTurn(ctx, a); if (!ctx.alive()) return; box.classList.remove('hid'); await hl(line, box); if (!ctx.alive()) return;
      }
    }
    ctx.next();
  };

  /* ---------- chợ từ, kể big book cuối khoá, bài hát ---------- */
  S.market = async function (ctx, st) {
    var ws = shuffle(PB.WS(st.words).filter(function (x) { return x.act; })).slice(0, 8), hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < ws.length; i++) {
      hold.innerHTML = ''; hold.appendChild(PB.actPic(ws[i])); await PB.micTurn(ctx, a); if (!ctx.alive()) return; hold.appendChild(el('b', 'pbg-word', PB.esc(ws[i].w))); await PB.sayWord(ws[i]); await wait(250);
    }
    ctx.next();
  };
  S.show = async function (ctx, st) {
    var ch = st.choices || [], hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    var srcs = ch.map(function (p) { return p.img; }), nodes = thumbs(srcs), pick = await new Promise(function (res) { var row = el('div', 'pbg-area'); hold.appendChild(row); nodes.forEach(function (n, i) { n.onclick = function () { res(i); }; row.appendChild(n); }); });
    if (!ctx.alive()) return; var p = ch[pick], v = pageView(p); hold.innerHTML = ''; hold.appendChild(v.wrap); await PB.playLine(p.lines[0]); await PB.micTurn(ctx, a); if (!ctx.alive()) return; ctx.next('Xong');
  };
  /* ---------- video YouTube của ngày (bài hát, truyện, hội thoại): chỉ nhúng, không tải về ---------- */
  function vidWords(v, k) { return (v.words || []).map(function (x) { return PB.W(x); }).filter(function (x) { return x.act; }).slice(0, k || 6); }
  /* sau video: nghe một từ trong bài, chạm đúng tranh; chạm sai không mất gì, nghe lại và thử tiếp */
  async function ytQuizG(ctx, v) {
    var ws = shuffle(vidWords(v, 8)).slice(0, 3); if (ws.length < 1) return;
    var extra = PB.WS((PB.unit.words || []).map(function (x) { return x.w; })).filter(function (x) { return x.act; });
    var pool = vidWords(v, 12).concat(extra);
    if (pool.length < 4) pool = pool.concat(PB.WS(Object.keys(PB.unit.wt)).filter(function (x) { return x.act; }).slice(0, 30));
    ctx.play.innerHTML = ''; var hold = el('div', 'pbg-hold'); ctx.play.append(el('p', 'pb-note', 'Nghe rồi chạm đúng tranh nhé'), hold);
    for (var r = 0; r < ws.length && ctx.alive(); r++) {
      var t = ws[r], opts = shuffle([t].concat(shuffle(pool.filter(function (x) { return x.w !== t.w; })).slice(0, 2)));
      var nodes = opts.map(function (o) { var b = el('button', 'pbg-opt'); b.type = 'button'; b.setAttribute('aria-label', 'tranh'); b.appendChild(PB.actPic(o)); return b; });
      PB.sayWord(t);
      var row = await touchPick(ctx, hold, nodes, opts.indexOf(t), function () { PB.sayWord(t); }); if (!ctx.alive()) return; await wait(500); row.remove();
    }
  }
  /* hội thoại: Leo nói câu mẫu, bé nói theo (không chấm đúng sai) */
  async function ytSayG(ctx, v) {
    var L = v.say || []; if (!L.length) return;
    ctx.play.innerHTML = ''; var bub = el('div', 'pb-bubble'), a = area(ctx); ctx.play.insertBefore(el('p', 'pb-note', 'Nghe Leo nói, rồi con nói theo nhé'), a); ctx.play.insertBefore(bub, a);
    for (var i = 0; i < L.length && ctx.alive(); i++) {
      bub.textContent = 'Leo: ' + L[i]; await PB.playLine({ text: L[i], who: 'leo' }); if (!ctx.alive()) return;
      bub.textContent = 'Con nói: ' + L[i]; await PB.micTurn(ctx, a); if (!ctx.alive()) return; await wait(250);
    }
  }
  S.yt = async function (ctx, st) {
    var v = st.video;
    if (!v) {  /* ngày chưa có video */
      var sg = PB.unit.song || {};
      if (sg.videoId) {
        var f = el('iframe', 'pbg-yt'); f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(sg.videoId) + '?rel=0'; f.title = 'Bài hát'; f.allow = 'autoplay; encrypted-media';
        var b = el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>Xong bài hát'); b.onclick = function () { ctx.next(); }; ctx.play.append(f, b);
      } else {
        ctx.play.appendChild(el('div', 'pb-slotcard', '<div class="pb-act big"><i></i><small>🎵 bài hát YouTube · ô trống</small></div>'));
        await wait(1200); if (ctx.alive()) ctx.next();
      }
      return;
    }
    if (v.kind === 'menu') {  /* ngày 60: bé chọn một trong các bài đã xem */
      ctx.play.append(el('p', 'pb-note', 'Con chọn một bài con thích nhé'));
      var grid = el('div', 'pb-choices'), pick = await new Promise(function (res) {
        (v.menuTitles || []).forEach(function (m) {
          var bb = el('button', 'pb-btn', '<b aria-hidden="true">' + (m.kind === 'story' ? '🎞️' : '🎵') + '</b>' + PB.esc(m.title));
          bb.type = 'button'; bb.onclick = function () { res(m); }; grid.appendChild(bb);
        });
        ctx.play.appendChild(grid);
      });
      if (!ctx.alive()) return;
      PB.saveProgress({ game: 'ytpick:' + pick.id, day: ctx.day });
      v = { id: pick.id, title: pick.title, channel: pick.channel, len: pick.len, kind: pick.kind, words: [], say: [], after: [] };
      ctx.play.innerHTML = '';
    }
    var stage = el('div', 'pb-ytstage'), done = el('button', 'pb-btn primary', '<b aria-hidden="true">✔</b>Xem xong'); done.type = 'button';
    ctx.play.append(stage, done);
    PB.ytMount(ctx, stage, v, function () { done.classList.add('hint'); });
    await new Promise(function (res) { done.onclick = res; });
    if (!ctx.alive()) return;
    ctx.play.innerHTML = '';
    var after = v.after || [];
    if (after.indexOf('nghe-chạm') >= 0) await ytQuizG(ctx, v);
    if (!ctx.alive()) return;
    if (after.indexOf('nói-theo') >= 0) await ytSayG(ctx, v);
    if (!ctx.alive()) return;
    PB.saveProgress({ game: 'yt:' + v.id, day: ctx.day });
    ctx.next();
  };
  S.game = null;
  S.bye = async function (ctx) { var c = wordCard('bye-bye', true), a = area(ctx); ctx.play.insertBefore(c, a); await PB.playLine({ text: 'Bye-bye!', who: 'bong' }); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return; ctx.next('Xong'); };

  /* ---------- chạy một ngày ---------- */
  var ICON = { hi: '👋', greet: '👋', thetu: '🃏', oxv: '🔁', bb: '📖', truyen: '🎞️', hoidap: '💬', magic: '✨', am: '🔤', game: '🎮', reader: '📗', market: '🛒', interview: '🎤', show: '🌟', yt: '🎵', bye: '👋' };
  PB.stepIcon = function (st) { return st.t === 'game' ? PB.unit.games[st.game].chips[0][0] === '👂' ? '🎮' : '🎮' : (ICON[st.t] || '•'); };
  PB.runDayG = function (host, dayNo, opts) {
    opts = opts || {}; var d = PB.unit.days[dayNo], steps = [{ t: 'hi', label: 'Bông chào, con đáp Hi!' }].concat(d.steps).concat([{ t: 'bye', label: 'Bye-bye!' }]), k = Math.max(0, Math.min(steps.length - 1, opts.from | 0));
    PB.dayProgress = []; PB.dayWeak = [];
    /* opts.from: bước bắt đầu (0 = chào, 1.. = các bước của ngày, cuối = bye); opts.to: dừng trước bước này rồi gọi onExit (phòng truyện); opts.onStep(k, st, tổng) mỗi khi vào bước */
    function go() {
      if (opts.to != null && k >= opts.to) { PB.stopAudio(); if (opts.onExit) opts.onExit(); return; }
      if (k >= steps.length) return finish();
      if (opts.onStep) { try { opts.onStep(k, steps[k], steps.length); } catch (e) { /* bỏ qua */ } }
      var st = steps[k], next = function () { k++; go(); };
      if (st.t === 'game') { PB.stopAudio(); PB.newRun(); host.dataset.step = 'game:' + st.game; var g = el('div'); host.innerHTML = ''; host.appendChild(g); PB.start(g, st.game, { day: dayNo, words: st.words, onExit: next }); return; }
      st.chips = [[ICON[st.t] || '•', PB.stepName(st)]]; st.parent = st.label || '';
      var ctx = PB.stepFrame(host, st, k, steps.length, next, dayNo); host.dataset.step = st.t + (st.bk ? ':' + st.bk : '') + (st.sm ? ':' + st.sm : '');
      var fn = S[st.t]; if (!fn) { ctx.play.textContent = '…'; return; }
      Promise.resolve(fn(ctx, st)).catch(function (e) { if (window.console) console.warn('bước lỗi', st.t, e); ctx.play.textContent = 'Có lỗi nhỏ. Con bấm Tiếp nhé.'; ctx.next(); });
    }
    function finish() {
      PB.stopAudio(); host.innerHTML = ''; var stage = el('section', 'pb-stage'), play = el('div', 'pb-play'), e = el('div', 'pb-end');
      e.innerHTML = '<div class="pb-star" aria-hidden="true">⭐</div><div class="pb-endt">Ngày ' + dayNo + '</div>'; var row = el('div', 'pb-row'), ok = el('button', 'pb-btn primary', '<b aria-hidden="true">✔</b>Xong'); ok.onclick = function () { if (opts.onExit) opts.onExit(); };
      row.appendChild(ok); e.appendChild(row); play.appendChild(e); stage.appendChild(play); host.appendChild(stage); PB.confetti(play); PB.sfx.ok(); PB.saveProgress({ game: 'day', day: dayNo });
    }
    go();
  };
  var NAME = { hi: 'Chào', greet: 'Chào', thetu: 'Thẻ từ', oxv: 'Ôn', bb: 'Big book', truyen: 'Truyện', hoidap: 'Hỏi đáp', magic: 'Phép thuật', am: 'Âm', reader: 'Reader', market: 'Chợ từ', interview: 'Phỏng vấn', show: 'Con kể', yt: 'Bài hát', bye: 'Tạm biệt' };
  PB.stepName = function (st) { return NAME[st.t] || st.t; };
})();
