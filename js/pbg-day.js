/* Pre B · web nhà · một ngày web (khoảng 12 phút) cho mọi unit, đọc từ ngày trong dữ liệu (PBD.units.<U>.days[n].steps).
   Các bước: hi, thetu, bb (nghe và chạm, đoán trang sau, điền từ, nói theo, kể), truyen (khung 1–3 lần), hoidap, am,
   game, reader (tuần trước), oxv (ôn xoay vòng), magic, market, interview, show, yt, bye.
   Mỗi bước: tranh + một từ, chữ tiếng Anh dưới tranh sáng theo giọng, chạm sai không trừ điểm, mic không chấm.
   Cần pb-core.js, pb-day.js (PB.playLine, PB.micTurn, PB.stepFrame) và pbg-games.js. */
(function () {
  'use strict';
  var PB = window.PB, el = PB.el, wait = PB.wait, shuffle = PB.shuffle, S = {};
  var WHO = { bong: 'Bông', leo: 'Leo', huou: 'Cô Hươu', anna: 'Anna', vu: 'Vũ', all: 'Cả lớp', puppy: 'Puppy', me2: 'Mẹ', ong: 'Ông', ba: 'Bà', ke: '📖' };
  PB.WHO = WHO;

  /* ---------- tiện ích ---------- */
  function lineBox(l) { return el('div', 'pbg-ln', '<span class="who ' + l.who + '">' + (WHO[l.who] || '') + '</span> ' + PB.esc(l.text)); }
  /* Khung reader có hai câu hỏi-đáp trong một dòng («What's your name? I'm Anna.»): tách thành hai bong bóng, tiếng vẫn là một tệp.
     Khi có data/vai.js thì ghi đúng tên từng người; không có thì chỉ hiện ❓💬. (Tester báo 24/12: cần tách hội thoại.) */
  function readerBox(l) {
    if (l.parts && l.parts.length) {   /* có bảng vai: mỗi câu một bong bóng, ghi đúng người nói */
      var hop = el('div', 'pbg-lns'); l.parts.forEach(function (x) { hop.appendChild(lineBox({ who: x[0], text: x[1] })); }); return hop;
    }
    var parts = String(l.text).split(/(?<=[.!?])\s+/).filter(Boolean);
    if (parts.length < 2 || !/\?$/.test(parts[0])) return lineBox(l);
    var box = el('div', 'pbg-lns');
    box.appendChild(el('div', 'pbg-ln ask', '<span class="who" aria-hidden="true">❓</span> ' + PB.esc(parts[0])));
    box.appendChild(el('div', 'pbg-ln ans', '<span class="who" aria-hidden="true">💬</span> ' + PB.esc(parts.slice(1).join(' '))));
    return box;
  }
  function area(ctx) { var a = el('div', 'pbg-micarea'); ctx.play.appendChild(a); return a; }
  function spoken(t) { return String(t).split(' / ')[0].replace(/_+/g, 'Bông').replace(/\s+\.\.\.\s*$/, ''); }
  async function hl(l, box) { box && box.classList.add('now'); await PB.playLine(l); box && box.classList.remove('now'); }
  function img(src, cls) { var i = el('img', cls); i.src = PB.mediaUrl(src); i.alt = ''; return PB.retryImg(i); }
  function wordCard(w, big) { w = PB.W(w); var c = el('button', 'pbg-card' + (big ? ' big' : '')); c.type = 'button'; c.append(PB.actPic(w), el('b', 'word', PB.esc(w.w))); c.onclick = function () { PB.sayWord(w); }; return c; }
  /* chọn một trong vài ô: đúng thì trả lời xong, sai thì lắc, đọc lại, không chặn */
  function touchPick(ctx, host, nodes, right, replay) {
    return new Promise(function (res) {
      var row = el('div', 'pbg-area'); row.dataset.n = nodes.length; host.appendChild(row); var done = false;
      if (replay) PB.setReplay(replay);   /* nút «Nghe lại» ở thanh dưới nghe lại đúng câu hỏi này */
      nodes.forEach(function (n, i) {
        n.onclick = function () {
          if (done || !ctx.alive()) return;
          if (i === right) { done = true; PB.lanNghe = (PB.lanNghe || 0) + 1; if (replay) PB.stopAudio(); PB.setReplay(null); n.classList.add('right'); PB.sfx.ok(); PB.confetti(ctx.play); res(row); }
          else { n.classList.add('wob'); PB.sfx.no(); setTimeout(function () { n.classList.remove('wob'); }, 500); if (replay) { PB.stopAudio(); replay(); } }
        };
        row.appendChild(n);
      });
    });
  }
  function otherWords(ws, target, k, text) { return PB.pickOthers(target, ws, k, text); }
  var NORM = function (t) { return String(t || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  function inText(w, text) { return new RegExp('(^|[^a-z])' + String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)', 'i').test(String(text)); }
  function pageView(p, hideText) {
    var wrap = el('div', 'pbg-bb'), tx = el('div', 'pbg-bbtx'), boxes = p.lines.map(function (l) { var b = lineBox(l); if (hideText) b.classList.add('hid'); tx.appendChild(b); return b; });
    wrap.append(img(p.img, 'pbg-bbimg'), tx); return { wrap: wrap, boxes: boxes };
  }
  /* tranh nhiễu đã soát bằng mắt cho từng tranh (data/vai.js → hoi): không cùng nghĩa, không cùng cảnh với tranh đúng */
  function khop(src) { var V = window.PBD && window.PBD.vai; return (V && V.hoi[src]) || null; }
  function tron(right, o) { var all = shuffle([right].concat(o)); return { srcs: all, right: all.indexOf(right) }; }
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
    PB.setReplay(function () { PB.playLine({ text: st.say || 'Hi!', who: 'bong' }); });
    await PB.playLine({ text: st.say || 'Hi!', who: 'bong' }); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return; ctx.next();
  };
  S.greet = async function (ctx, st) {
    var ws = PB.WS(st.words), a = area(ctx), c = el('div', 'pbg-hold'); ctx.play.insertBefore(c, a);
    for (var i = 0; i < ws.length; i++) {
      c.innerHTML = ''; c.appendChild(wordCard(ws[i], true)); PB.setReplay(function (w) { return function () { PB.sayWord(w); }; }(ws[i])); await PB.sayWord(ws[i]); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
    }
    ctx.next();
  };

  /* ---------- thẻ từ ---------- */
  S.thetu = async function (ctx, st) {
    var ws = PB.WS(st.words), quick = st.quick || ws.length > 9, hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < ws.length; i++) {
      hold.innerHTML = ''; hold.appendChild(wordCard(ws[i], true)); PB.setReplay(function (w) { return function () { PB.sayWord(w); }; }(ws[i])); await PB.sayWord(ws[i]); if (!ctx.alive()) return;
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
  function dedupeQs(qs) {   /* bỏ cặp hỏi-đáp trùng y hệt (tester thấy «Are you a boy?» 3 lần liền) */
    var seen = {}; return (qs || []).filter(function (q) { var k = NORM(q.q) + '|' + NORM(q.a); if (seen[k]) return false; seen[k] = 1; return true; });
  }
  /* Người hỏi và người đáp: lấy theo GIỌNG THẬT của câu, và hai người phải khác nhau (tester 25/12: nhãn Leo mà giọng Bông; Bông tự chào Bông). */
  var HOI = ['leo', 'huou', 'me2', 'anna', 'vu', 'bong'], DAP = ['bong', 'all', 'huou', 'leo', 'anna', 'vu'];
  function capThoai(q) {
    if (!PB.aiNoi) return { h: { text: spoken(q.q || ''), who: 'leo' }, hn: 'Leo: ', d: { text: spoken(q.a), who: 'bong' }, dn: 'Bông: ', dt: q.a.split(' / ')[0] };
    var h = q.q ? PB.aiNoi(spoken(q.q), HOI) : { who: null }, ten = /_/.test(q.a), dt = q.a.split(' / ')[0], d;
    if (ten && h.who === 'bong') { dt = "I'm Leo."; d = PB.aiNoi(dt, ['leo']); }   /* Bông hỏi tên thì Leo đáp */
    else { if (ten) dt = spoken(q.a); d = PB.aiNoi(spoken(q.a), DAP.filter(function (w) { return w !== h.who; })); if (!d.who) d = PB.aiNoi(spoken(q.a), DAP); }
    return { h: h, hn: h.who ? WHO[h.who] + ': ' : '', d: d, dn: d.who && d.who !== h.who ? WHO[d.who] + ': ' : '🔊 ', dt: dt };
  }
  async function turns(ctx, qs, magic) {
    qs = dedupeQs(qs); var hold = el('div', 'pbg-hold'), bub = el('div', 'pb-bubble'), a = area(ctx); ctx.play.insertBefore(bub, a); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i]; hold.innerHTML = ''; if (q.w) hold.appendChild(wordCard(q.w, true));
      var c = capThoai(q);
      if (q.q) { bub.textContent = c.hn + q.q; PB.setReplay(function (x) { return function () { PB.playLine(x); }; }(c.h)); await PB.playLine(c.h); if (!ctx.alive()) return; }
      bub.textContent = (q.q ? 'Con nói: ' : 'Con nói: ') + q.a.split(' / ')[0]; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
      if (magic) { var sp = el('div', 'pbg-sparkle', '✨'); hold.appendChild(sp); PB.sfx.ok(); PB.confetti(ctx.play); }
      bub.textContent = c.dn + c.dt; await PB.playLine(c.d); if (!ctx.alive()) return; await wait(300);
    }
    bub.remove();
  }
  S.hoidap = async function (ctx, st) { await turns(ctx, st.qs || []); if (ctx.alive()) ctx.next(); };
  S.magic = async function (ctx, st) { await turns(ctx, st.qs || [], true); if (ctx.alive()) ctx.next(); };
  S.interview = async function (ctx, st) {
    var qs = dedupeQs(st.qs), hold = el('div', 'pbg-hold'), bub = el('div', 'pb-bubble'), a = area(ctx); ctx.play.insertBefore(bub, a); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < qs.length; i++) {
      hold.innerHTML = ''; var q = qs[i], ai = PB.aiNoi ? PB.aiNoi(spoken(q.q || q.a), HOI) : { text: spoken(q.q || q.a), who: 'leo' };
      bub.textContent = (ai.who ? WHO[ai.who] + ': ' : '') + (q.q || q.a.split(' / ')[0]) + '  (' + (i + 1) + '/' + qs.length + ')';
      await PB.playLine(ai); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
    }
    ctx.next('Xong phỏng vấn');
  };

  /* ---------- big book ---------- */
  S.bb = async function (ctx, st) {
    var ps = st.pages || [], book = st.book && st.book.length ? st.book : ps, pool = st.pool || [], bk = st.bk, hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    if (!book.length) { ctx.next(); return; }
    PB.preload(book.map(function (x) { return x.img; }).concat(pool));
    async function playPage(p, v, quick) { for (var i = 0; i < p.lines.length; i++) { await hl(p.lines[i], v.boxes[i]); if (!ctx.alive()) return false; if (!quick) await wait(150); } return true; }
    async function showPage(p, hide) { hold.innerHTML = ''; var v = pageView(p, hide); hold.appendChild(v.wrap); return v; }
    /* 3 tranh để chọn: đúng + 2 trang khác (không lấy trang đúng, không lấy trang đang xem, không lặp tranh) */
    function imgOpts(correctImg, extra, avoid) {
      var bad = [correctImg].concat(avoid || []), seen = {}, cand = pool.filter(function (x) { if (bad.indexOf(x) >= 0 || seen[x]) return false; seen[x] = 1; return true; });
      var others = PB.pickScenes(correctImg, cand, extra || 2), all = shuffle([correctImg].concat(others)); return { srcs: all, right: all.indexOf(correctImg) };
    }
    if (bk === 'listen_touch' || bk === 'listen_all') {
      for (var i = 0; i < book.length; i++) { var v = await showPage(book[i]); if (!(await playPage(book[i], v, bk === 'listen_all'))) return; }
    }
    if (bk === 'listen_touch') {
      for (var j = 0; j < ps.length; j++) {
        var kh = khop(ps[j].img); if (PB.unit && window.PBD.vai && !kh) continue;   /* trang không có câu nào chỉ đúng riêng nó: không hỏi */
        hold.innerHTML = ''; var line = ps[j].lines[kh ? kh.i : ps[j].lines.length - 1], o = kh ? tron(ps[j].img, kh.o) : imgOpts(ps[j].img), nodes = thumbs(o.srcs); hold.appendChild(lineBox(line));
        var rep = function (l) { return function () { PB.playLine(l); }; }(line); PB.playLine(line);
        var row = await touchPick(ctx, hold, nodes, o.right, rep); if (!ctx.alive()) return; await wait(500); row.remove();
      }
    } else if (bk === 'predict') {
      var revealed = null, v2 = null;   /* trang vừa lật ra sau khi đoán đúng: đã xem và nghe rồi, vòng sau không lặp lại */
      for (var k = 0; k < ps.length; k++) {
        var idx = book.map(function (x) { return x.img; }).indexOf(ps[k].img), nx = book[Math.min(idx + 1, book.length - 1)];
        if (revealed !== ps[k]) { v2 = await showPage(ps[k]); if (!(await playPage(ps[k], v2))) return; }
        if (nx.img === ps[k].img) continue;   /* trang cuối sách: không còn trang sau để đoán */
        var kh2 = khop(nx.img), o2 = kh2 && kh2.o.indexOf(ps[k].img) < 0 ? tron(nx.img, kh2.o) : imgOpts(nx.img, 2, [ps[k].img]), bub2 = el('div', 'pb-bubble', '❓'); hold.appendChild(bub2);
        var row2 = await touchPick(ctx, hold, thumbs(o2.srcs), o2.right, function (pg) { return async function () { var toi = PB.lanNghe = (PB.lanNghe || 0) + 1, run = PB.run; for (var z = 0; z < pg.lines.length; z++) { if (toi !== PB.lanNghe || run !== PB.run) return; await PB.playLine(pg.lines[z]); } }; }(ps[k])); if (!ctx.alive()) return;
        row2.remove(); bub2.remove(); var vn = await showPage(nx); if (!(await playPage(nx, vn, true))) return; revealed = nx; v2 = vn; await wait(300);
      }
    } else if (bk === 'cloze') {
      var uw = PB.WS(PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act; });
      for (var m = 0; m < ps.length; m++) {
        var pg = ps[m], ln = pg.lines[pg.lines.length - 1], hit = uw.filter(function (x) { return new RegExp('\\b' + x.w + '\\b', 'i').test(ln.text); }).sort(function (x, y) { return y.w.length - x.w.length; })[0];
        var v3 = await showPage(pg); if (!hit) { await playPage(pg, v3); continue; }
        var txt = ln.text.replace(new RegExp('\\b' + hit.w + '\\b', 'i'), '___'); v3.boxes[v3.boxes.length - 1].lastChild.textContent = ' ' + txt;
        await PB.speakCloze(ln.text, txt.replace('___', '…')); if (!ctx.alive()) return;
        var opts = shuffle([hit].concat(otherWords(uw, hit, 2, ln.text))), nodes3 = opts.map(function (w) { return wordCard(w); });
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

  /* ---------- truyện khung ----------
     Trước đây mỗi dòng chỉ có MỘT thẻ từ làm đáp án, hay không liên quan tới câu (vd «Ding, dong!» → hello), nhiễu lấy ngẫu nhiên.
     Nay mỗi dòng tự chọn cách hỏi: (1) CẢNH: có trang big book/reader của unit mang đúng câu này → chọn đúng trang; (2) TỪ: từ gắn với dòng
     có thật trong câu → chọn đúng thẻ từ, nhiễu qua bộ chọn chung; (3) không có tranh khớp → nghe và nói theo, không bắt chạm. */
  function sceneList() {
    var u = PB.unit, out = [];
    ((u.bigbook && u.bigbook.pages) || []).forEach(function (p) { out.push({ img: p.img, src: 'bb', texts: p.lines.map(function (l) { return NORM(l.text); }) }); });
    ((u.reader && u.reader.frames) || []).forEach(function (f) { out.push({ img: f.img, src: 'rd', texts: [NORM(f.text)] }); });
    return out;
  }
  function truyenPlan(l, scenes, words) {
    /* bảng soát tay (25/12): tr.r = tranh đúng, tr.o = 2 tranh nhiễu; chỉ có r = xem tranh rồi nói theo; không có r = không hiện tranh */
    if (l.tr) return l.tr.o ? { kind: 'scene', right: l.tr.r, others: l.tr.o } : { kind: l.tr.r ? 'sceneview' : 'say', img: l.tr.r };
    var t = NORM(l.text), w = PB.W(l.pic), hit = scenes.filter(function (x) { return x.texts.indexOf(t) >= 0; })[0];
    if (hit) {
      var seen = {}, cand = scenes.filter(function (x) {
        if (x.src !== hit.src || x.img === hit.img || x.texts.indexOf(t) >= 0 || seen[x.img]) return false; seen[x.img] = 1; return true;
      });
      if (cand.length >= 2) return { kind: 'scene', right: hit.img, others: PB.pickScenes({ img: hit.img, text: l.text }, cand.map(function (x) { return { img: x.img, text: x.texts.join(' ') }; }), 2) };
    }
    if (w && w.act && PB.taught(w) && inText(w.w, l.text)) return { kind: 'word', right: w };
    return { kind: hit ? 'sceneview' : 'say', img: hit && hit.img };
  }
  PB.truyenPlan = truyenPlan; PB.sceneList = sceneList;   /* mở ra để kiểm thử */
  S.truyen = async function (ctx, st) {
    var ls = (PB.unit.story && PB.unit.story.lines) || [], words = PB.WS(PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act; }), hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    if (!ls.length) { ctx.next(); return; }
    var scenes = sceneList(); PB.preload(scenes.map(function (x) { return x.img; }));
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i], box = lineBox(l), plan = truyenPlan(l, scenes, words); hold.innerHTML = '';
      var again = function (ln) { return function () { PB.playLine(ln); }; }(l);
      if (st.sm === 'touch' && (plan.kind === 'scene' || plan.kind === 'word')) {
        hold.appendChild(box); PB.playLine(l); var nodes, right;
        if (plan.kind === 'scene') { var srcs = shuffle([plan.right].concat(plan.others)); nodes = thumbs(srcs); right = srcs.indexOf(plan.right); }
        else {
          var opts = shuffle([plan.right].concat(otherWords(words, plan.right, 2, l.text)));
          nodes = opts.map(function (x) { var b = el('button', 'pbg-opt'); b.type = 'button'; b.setAttribute('aria-label', x.w); b.appendChild(PB.actPic(x)); return b; }); right = opts.indexOf(plan.right);
        }
        var row = await touchPick(ctx, hold, nodes, right, again); if (!ctx.alive()) return; await wait(400); row.remove();
        continue;
      }
      /* nghe và nói theo / kể theo tranh (cũng dùng cho dòng không có tranh khớp): tranh hiện chỉ khi thật sự khớp câu */
      var pic = plan.kind === 'scene' ? img(plan.right, 'pbg-bbimg') : plan.kind === 'sceneview' ? img(plan.img, 'pbg-bbimg') : plan.kind === 'word' ? PB.actPic(plan.right) : null;
      if (pic) hold.appendChild(pic); hold.appendChild(box); PB.setReplay(again);
      if (st.sm === 'tell' && pic) { box.classList.add('hid'); await PB.micTurn(ctx, a); if (!ctx.alive()) return; box.classList.remove('hid'); await hl(l, box); if (!ctx.alive()) return; }
      else { await hl(l, box); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return; }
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
        var opts = shuffle([good].concat(PB.pickOthers(good, all, 2))), nodes = opts.map(function (x) { var b = el('button', 'pbg-opt'); b.type = 'button'; b.setAttribute('aria-label', x.w); b.appendChild(PB.actPic(x)); b.appendChild(el('small', null, PB.esc(x.w))); return b; });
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
    PB.preload(fr.map(function (x) { return x.img; }).concat(pool));
    for (var i = 0; i < fr.length; i++) {
      var f = fr[i], line = { text: f.text, clip: f.clip, who: f.parts ? f.parts[0][0] : 'bong', parts: f.parts }, kr = khop(f.img); hold.innerHTML = '';
      if (st.sm === 'touch' && !kr && f.parts) {   /* câu không chỉ ra được đúng một tranh («What's this?», «Look!»…): xem tranh, nghe và nói theo */
        var bx = readerBox(line); hold.append(img(f.img, 'pbg-bbimg'), bx); PB.setReplay(function (l) { return function () { PB.playLine(l); }; }(line)); await hl(line, bx); if (!ctx.alive()) return; await PB.micTurn(ctx, a); if (!ctx.alive()) return;
      } else if (st.sm === 'touch') {
        /* nhiễu: khung khác có LỜI khác hoặc tranh trong kho; chọn tranh xa nhất và xa nhau nhất (không để 3 tranh cùng một cảnh) */
        var cands = fr.filter(function (x) { return x.img !== f.img && NORM(x.text) !== NORM(f.text); }).map(function (x) { return { img: x.img, text: x.text }; }).concat(pool.filter(function (x) { return x !== f.img; }));
        var others = kr ? kr.o : PB.pickScenes({ img: f.img, text: f.text }, cands, 2);
        var srcs = shuffle([f.img].concat(others)); hold.appendChild(readerBox(line)); PB.playLine(line);
        var row = await touchPick(ctx, hold, thumbs(srcs), srcs.indexOf(f.img), function () { PB.playLine(line); }); if (!ctx.alive()) return; await wait(300); row.remove();
      } else {
        var box = readerBox(line); box.classList.add('hid'); hold.append(img(f.img, 'pbg-bbimg'), box); await PB.micTurn(ctx, a); if (!ctx.alive()) return; box.classList.remove('hid'); PB.setReplay(function () { PB.playLine(line); }); await hl(line, box); if (!ctx.alive()) return;
      }
    }
    ctx.next();
  };

  /* ---------- chợ từ, kể big book cuối khoá, bài hát ---------- */
  S.market = async function (ctx, st) {
    var ws = shuffle(PB.WS(st.words).filter(function (x) { return x.act; })).slice(0, 8), hold = el('div', 'pbg-hold'), a = area(ctx); ctx.play.insertBefore(hold, a);
    for (var i = 0; i < ws.length; i++) {
      hold.innerHTML = ''; hold.appendChild(PB.actPic(ws[i])); PB.setReplay(function (w) { return function () { PB.sayWord(w); }; }(ws[i])); await PB.micTurn(ctx, a); if (!ctx.alive()) return; hold.appendChild(el('b', 'pbg-word', PB.esc(ws[i].w))); await PB.sayWord(ws[i]); await wait(250);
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
  /* sau video: nghe một từ trong bài, chạm đúng tranh; chạm sai không mất gì, nghe lại và thử tiếp.
     Chỉ hỏi từ ĐÃ HỌC tới tuần này (tuần mở đầu không hỏi hello, goodbye, friend); đáp án nhiễu qua bộ chọn chung. */
  async function ytQuizG(ctx, v) {
    var vw = vidWords(v, 12).filter(function (x) { return PB.taught(x); }), ws = shuffle(vw.slice()).slice(0, 3); if (ws.length < 1) return;
    var extra = PB.WS((PB.unit.words || []).map(function (x) { return x.w; })).filter(function (x) { return x.act; }), pool = vw.concat(extra);
    ctx.play.innerHTML = ''; var hold = el('div', 'pbg-hold'); ctx.play.append(el('p', 'pb-note', 'Nghe rồi chạm đúng tranh nhé'), hold);
    for (var r = 0; r < ws.length && ctx.alive(); r++) {
      var t = ws[r], opts = shuffle([t].concat(PB.pickOthers(t, pool, 2)));
      var nodes = opts.map(function (o) { var b = el('button', 'pbg-opt'); b.type = 'button'; b.setAttribute('aria-label', 'tranh'); b.appendChild(PB.actPic(o)); return b; });
      PB.sayWord(t);
      var row = await touchPick(ctx, hold, nodes, opts.indexOf(t), function (w) { return function () { PB.sayWord(w); }; }(t)); if (!ctx.alive()) return; await wait(500); row.remove();
    }
  }
  /* hội thoại: Leo nói câu mẫu, bé nói theo (không chấm đúng sai). Có tranh minh hoạ: thẻ từ có trong câu, không thì thẻ đầu của video. */
  function picForLine(text, v) {
    var c = vidWords(v, 12).filter(function (x) { return PB.taught(x); });
    return c.filter(function (x) { return inText(x.w, text); })[0] || c[0] || null;
  }
  async function ytSayG(ctx, v) {
    var L = v.say || []; if (!L.length) return;
    ctx.play.innerHTML = ''; var bub = el('div', 'pb-bubble'), a = area(ctx), hold = el('div', 'pbg-hold'); ctx.play.insertBefore(el('p', 'pb-note', 'Nghe Leo nói, rồi con nói theo nhé'), a); ctx.play.insertBefore(hold, a); ctx.play.insertBefore(bub, a);
    for (var i = 0; i < L.length && ctx.alive(); i++) {
      hold.innerHTML = ''; var pw = picForLine(L[i], v); if (pw) hold.appendChild(wordCard(pw, true));
      PB.setReplay(function (t) { return function () { PB.playLine({ text: t, who: 'leo' }); }; }(L[i]));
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
      if (steps[k].t === 'bye' && opts.thieu && opts.thieu().length) return conThieu(opts.thieu());   /* còn bước chưa học: chưa tạm biệt, chưa tính xong ngày */
      if (opts.onStep) { try { opts.onStep(k, steps[k], steps.length); } catch (e) { /* bỏ qua */ } }
      var st = steps[k], next = function () {
        if (opts.onXong && st.t !== 'hi' && st.t !== 'bye') opts.onXong(k);
        k++; if (opts.boQua) while (k < steps.length - 1 && opts.boQua(k)) k++;   /* bước đã học rồi thì đi tiếp tới bước chưa học */
        go();
      };
      if (st.t === 'game') { PB.stopAudio(); PB.newRun(); host.dataset.step = 'game:' + st.game; var g = el('div'); host.innerHTML = ''; host.appendChild(g); PB.start(g, st.game, { day: dayNo, words: st.words, onExit: next }); return; }
      st.chips = [[ICON[st.t] || '•', PB.stepName(st)]]; st.parent = st.label || '';
      var ctx = PB.stepFrame(host, st, k, steps.length, next, dayNo); host.dataset.step = st.t + (st.bk ? ':' + st.bk : '') + (st.sm ? ':' + st.sm : '');
      if (opts.onXong && st.t !== 'hi' && st.t !== 'bye') { var hienSao = ctx.next, kNay = k; ctx.next = function (l) { opts.onXong(kNay); hienSao(l); }; }   /* hiện ngôi sao là đã học xong bước, kể cả khi bé thoát ngay ở đó */
      var fn = S[st.t]; if (!fn) { ctx.play.textContent = '…'; return; }
      Promise.resolve(fn(ctx, st)).catch(function (e) { if (window.console) console.warn('bước lỗi', st.t, e); ctx.play.textContent = 'Có lỗi nhỏ. Con bấm Tiếp nhé.'; ctx.next(); });
    }
    function conThieu(ds) {
      PB.stopAudio(); PB.newRun(); host.innerHTML = ''; host.dataset.step = 'thieu'; var stage = el('section', 'pb-stage'), play = el('div', 'pb-play'), e = el('div', 'pb-end');
      e.innerHTML = '<div class="pb-star" aria-hidden="true">👏</div><div class="pb-endt">Còn ' + ds.length + ' bước nữa!</div><p>Bước ' + ds.join(', ') + '</p>';
      var row = el('div', 'pb-row'), tiep = el('button', 'pb-btn primary', '<b aria-hidden="true">▶</b>Học tiếp: Bước ' + ds[0]), nghi = el('button', 'pb-btn', 'Để sau');
      tiep.type = nghi.type = 'button'; tiep.onclick = function () { k = ds[0]; go(); }; nghi.onclick = function () { if (opts.onExit) opts.onExit(); };
      row.append(tiep, nghi); e.appendChild(row); play.appendChild(e); stage.appendChild(play); host.appendChild(stage); PB.sfx.ok();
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
