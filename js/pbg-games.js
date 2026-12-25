/* Pre B · web nhà · bản tổng quát dùng TRANH TỪ (thay cho bản màu của U11): 5 loại game 1, 2, 3, 5, 6.
   Cần pb-core.js. Dữ liệu: PBD.common (wt, clips, audio, qaT, on) và PB.unit (games, words, frame).
   Quy tắc như bản U11: lượt đầu là bài mẫu (xám, tự chạy), chạm sai không bị chặn, không đồng hồ, nút từ 64 px. */
(function () {
  'use strict';
  var PB = window.PB, el = PB.el, shuffle = PB.shuffle, wait = PB.wait;
  PB.mediaBase = (window.PB_ROOT || '') + 'media/';

  /* ---------- tiện ích dùng chung cho mọi trò và bước ---------- */
  PB.W = function (w) { if (w && typeof w === 'object') return w; var t = PB.unit && PB.unit.wt; return (t && t[w]) || { w: w, act: null, snd: null }; };
  PB.WS = function (a) { return (a || []).map(PB.W); };

  /* ---------- đáp án nhiễu: chỉ từ ĐÃ HỌC, không trùng tranh, không dễ nhầm nghĩa ----------
     Tranh từ là chân dung bé làm động tác nên nhiều từ trông như nhau (hi, hello, goodbye, five đều vẫy tay).
     Mỗi nhóm dưới đây: trong một lượt chọn chỉ được có MỘT từ của nhóm. (Tester báo 24/12: đáp án nhiễu trùng nghĩa, hỏi từ chưa học.) */
  var ORDER = ['O', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'R1', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12', 'R2'];
  var NHOM = {
    chao: ['hi', 'hello', 'bye-bye', 'goodbye', 'good morning', 'five', 'ten', 'no', 'hands'],   /* đều là giơ bàn tay */
    so: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'name', 'how many', 'how old are you'],
    nguoi: ['boy', 'girl', 'friend', 'teacher', 'mommy', 'daddy', 'baby', 'brother', 'sister', 'grandma', 'grandpa', 'family'],
    camxuc: ['happy', 'smile', 'sad', 'angry', 'tired', 'sleepy', 'hungry'],
    thoitiet: ['sunny', 'hot', 'rainy', 'cloudy', 'windy', 'cold'],
    cothe: ['head', 'eyes', 'ears', 'nose', 'mouth', 'hands', 'feet', 'touch', 'look', 'listen'],
    sinhnhat: ['birthday', 'cake'],
    chimat: ['look', 'smile', 'eyes'],   /* đều là chỉ tay lên má, mắt */
    ghe: ['sit down', 'stand up', 'chair'], ban: ['desk', 'table'], giuong: ['bed', 'sleepy'], cho: ['dog', 'touch', 'puppy'],
    dochoi: ['ball', 'toy', 'how many', 'blue'], tao: ['apple', 'red'], chuoi: ['banana', 'yellow'], cam: ['juice', 'orange'], banh: ['cake', 'pink'], ech: ['frog', 'green'], tho: ['rabbit', 'white'], meo: ['cat', 'black']
  };
  var NHOM_CUA = {}; Object.keys(NHOM).forEach(function (g) { NHOM[g].forEach(function (w) { (NHOM_CUA[w] = NHOM_CUA[w] || []).push(g); }); });
  PB.taught = function (w) {   /* từ đã học tới unit đang học? */
    w = PB.W(w); var cur = ORDER.indexOf(PB.unit && PB.unit.unit), at = ORDER.indexOf(w.unit);
    return cur < 0 || at < 0 || at <= cur;
  };
  PB.conflict = function (a, b) {
    a = PB.W(a); b = PB.W(b); if (a.w === b.w) return true; if (a.act && a.act === b.act) return true;
    var ga = NHOM_CUA[a.w] || [], gb = NHOM_CUA[b.w] || []; return ga.some(function (g) { return gb.indexOf(g) >= 0; });
  };
  PB.allTaught = function () { return PB.WS(Object.keys((PB.unit && PB.unit.wt) || {})).filter(function (x) { return x.act && PB.taught(x); }); };
  function reEsc(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  /* chọn k từ nhiễu cho `target`: ưu tiên từ trong `pool`, rồi tới mọi từ đã học; bỏ từ xuất hiện trong câu `text`; nới dần nếu thiếu */
  PB.pickOthers = function (target, pool, k, text) {
    target = PB.W(target); var chosen = [], low = text ? String(text).toLowerCase() : '', all = PB.allTaught();
    function ok(x, strict) {
      if (!x.act || x.w === target.w || !PB.taught(x)) return false;
      if (chosen.some(function (c) { return c.w === x.w; })) return false;
      if (low && new RegExp('(^|[^a-z])' + reEsc(x.w) + '([^a-z]|$)').test(low)) return false;
      if (strict) { if (PB.conflict(x, target)) return false; if (chosen.some(function (c) { return PB.conflict(x, c); })) return false; }
      else if (x.act === target.act || chosen.some(function (c) { return c.act === x.act; })) return false;
      return true;
    }
    [true, false].forEach(function (strict) {
      [PB.WS(pool || []), all].forEach(function (list) {
        shuffle(list.slice()).forEach(function (x) { if (chosen.length < k && ok(x, strict)) chosen.push(x); });
      });
    });
    return chosen;
  };
  /* ---------- đáp án nhiễu là TRANH CẢNH (reader, big book, truyện) ----------
     Tester 24/12: 3 tranh «Hello, friend / girl / boy» đều là hai bé vẫy tay nhau nên không phân biệt được.
     Độ giống nhau đo sẵn trong data/sim.js (cong-cu/do_do_giong_tranh.py); cặp không có trong bảng = khác hẳn. */
  PB.sceneDist = function (a, b) {
    if (a === b) return 0; var S = (window.PBD && window.PBD.sim) || {};
    if (S[a] && S[a][b] != null) return S[a][b]; if (S[b] && S[b][a] != null) return S[b][a]; return 120;
  };
  function textGroups(t) {   /* các nhóm nghĩa (chào hỏi, người, số…) mà câu chạm tới */
    var low = ' ' + String(t || '').toLowerCase().replace(/[^a-z' ]+/g, ' ') + ' ', out = {};
    Object.keys(NHOM_CUA).forEach(function (w) { if (low.indexOf(' ' + w + ' ') >= 0) NHOM_CUA[w].forEach(function (g) { out[g] = 1; }); });
    return out;
  }
  function shared(a, b) { var n = 0; Object.keys(a).forEach(function (g) { if (b[g]) n++; }); return n; }
  /* chọn k tranh nhiễu cho `right` ({img,text} hoặc đường dẫn) từ `cands` (đường dẫn hoặc {img,text}): xa tranh đúng và xa nhau nhất, câu cùng nhóm nghĩa bị trừ điểm; trả về đường dẫn */
  PB.pickScenes = function (right, cands, k) {
    var R = typeof right === 'string' ? { img: right, text: '' } : right, gR = textGroups(R.text), seen = {}, pool = [], out = [];
    (cands || []).forEach(function (c) { c = typeof c === 'string' ? { img: c, text: '' } : c; if (c.img === R.img || seen[c.img]) return; seen[c.img] = 1; pool.push({ img: c.img, g: c.text ? textGroups(c.text) : {} }); });
    while (out.length < k && pool.length) {
      var sc = pool.map(function (c) {
        var d = PB.sceneDist(c.img, R.img); out.forEach(function (o) { d = Math.min(d, PB.sceneDist(c.img, o.img)); });
        return { c: c, s: d - 20 * shared(c.g, gR) };
      });
      var best = Math.max.apply(null, sc.map(function (x) { return x.s; })), lim = Math.min(90, best - 15);
      var ok = sc.filter(function (x) { return x.s >= lim; }), pick = ok[Math.floor(Math.random() * ok.length)].c;
      out.push(pick); pool.splice(pool.indexOf(pick), 1);
    }
    return out.map(function (x) { return x.img; });
  };
  /* chọn n từ khác nhau (lật thẻ): không có hai từ dễ nhầm trong cùng ván */
  PB.pickDistinct = function (words, n) {
    var out = [];
    shuffle(PB.WS(words).slice()).forEach(function (x) { if (out.length < n && !out.some(function (c) { return PB.conflict(x, c); })) out.push(x); });
    shuffle(PB.WS(words).slice()).forEach(function (x) { if (out.length < n && !out.some(function (c) { return c.w === x.w; })) out.push(x); });
    return out;
  };
  /* nói một từ rồi (nếu câu mẫu thật sự có từ đó) nói cả câu, để tai nghe khớp với hình vừa chọn */
  PB.sayAfter = async function (w) {
    w = PB.W(w); await PB.sayWord(w);
    var a = (PB.sentence(w) || {}).a || '';
    if (a && new RegExp('(^|[^a-z])' + reEsc(w.w) + '([^a-z]|$)', 'i').test(a) && a.replace(/[^a-z ]/gi, '').trim().toLowerCase() !== w.w.toLowerCase()) await PB.speak(a);
  };
  PB.actPic = function (w) {
    w = PB.W(w); var d = el('div', 'pb-act'); d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'tranh ' + w.w);
    if (w.act) { var i = el('img'); i.src = PB.mediaUrl(w.act); i.alt = ''; PB.retryImg(i); d.appendChild(i); } else { d.innerHTML = '<i></i><small>' + PB.esc(w.w) + '</small>'; }
    return d;
  };
  PB.flash = function (w) { w = PB.W(w); var c = el('div', 'pb-flash'); c.append(PB.actPic(w), el('b', null, PB.esc(w.w))); return c; };
  PB.start = function (host, gameId, opts) {
    opts = opts || {};
    var ctx = PB.ctx(host, gameId, opts);
    var ws = PB.WS(opts.words && opts.words.length ? opts.words : PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act; });
    ctx.words = ws.length >= 3 ? ws : PB.WS(PB.unit.words.map(function (x) { return x.w; })).filter(function (x) { return x.act; });
    ctx.opts = opts;
    var fn = PB.games[gameId];
    if (!fn) { ctx.play.textContent = 'Chưa có trò này.'; return; }
    fn(ctx);
  };
  /* câu mẫu cho một từ: tìm mẫu câu của unit (hoặc các unit trước) có từ này trong danh sách từ */
  PB.sentence = function (w) {
    w = PB.W(w); var C = PBD.common, best = null, code;
    var order = Object.keys(C.qaT).sort(function (a, b) { return (a.indexOf(w.unit) === 0 ? 0 : 1) - (b.indexOf(w.unit) === 0 ? 0 : 1); });
    for (var i = 0; i < order.length; i++) { code = order[i]; if (C.qaT[code].pool.indexOf(w.w) >= 0) { best = C.qaT[code]; break; } }
    if (!best) return { q: '', a: w.w + '!', both: w.w + '!' };
    var sub = function (t) { return t.replace(/\{w\}/g, w.w).replace(/\{on\}/g, C.on[w.w] || 'On the ' + w.w + '!'); };
    var q = PB.fixQ(sub(best.q)), a = PB.fixQ(sub(best.a));
    return { q: q, a: a, both: [q, a].filter(Boolean).join(' ') };
  };
  PB.pastel = ['#ffd6d1', '#fde7b0', '#cdeccf', '#cfe5fb', '#e6d6f7', '#ffd9ec'];
  function btn(icon, label, cls) { return el('button', 'pb-btn' + (cls ? ' ' + cls : ''), '<b aria-hidden="true">' + icon + '</b>' + PB.esc(label)); }
  function others(ctx, target, k) { return PB.pickOthers(target, ctx.words, k); }
  function opt(w, cls, label) {
    var b = el('button', 'pbg-opt ' + (cls || '')); b.type = 'button'; b.setAttribute('aria-label', w.w);
    b.appendChild(PB.actPic(w)); if (label) b.appendChild(el('small', null, PB.esc(w.w))); return b;
  }
  function pick(ctx, n) { var q = shuffle(ctx.words); while (q.length < n) q = q.concat(shuffle(ctx.words)); return q.slice(0, n); }
  PB.pbgOpt = opt;

  /* ===== 1 · Bong bóng: nghe từ, chạm bóng có hình đúng ===== */
  PB.games.g1 = async function (ctx) {
    var TOTAL = ctx.g.rounds, queue = pick(ctx, TOTAL), requeued = {}, done = 0, target = null, locked = false, first = true;
    var area = el('div', 'pbg-area balloons'), slot = el('div', 'pb-slot'), row = el('div', 'pb-row'), rep = btn('🔊', 'Nghe');
    row.appendChild(rep); ctx.play.append(area, slot, row); ctx.setDots(TOTAL);
    rep.onclick = function () { if (target) PB.sayWord(target); };
    PB.setReplay(function () { if (target) PB.sayWord(target); });
    function draw(opts, sample) {
      area.innerHTML = ''; area.dataset.n = opts.length;
      opts.forEach(function (o, i) {
        var b = opt(o, 'balloon' + (sample ? (o.w === target.w ? ' sample' : ' dim') : '')); b.style.background = PB.pastel[(i + done) % 6]; b.style.animationDelay = (i * 0.4) + 's';
        if (!sample) b.onclick = function () { choose(b, o); }; area.appendChild(b);
      });
    }
    async function round() {
      if (!ctx.alive()) return;
      if (!queue.length) { ctx.finish('Con giỏi quá!', 'Con nghe và chạm đúng ' + (TOTAL - 1) + ' hình.'); return; }
      target = queue.shift(); locked = false; slot.innerHTML = '';
      if (first) { first = false; draw(shuffle([target].concat(others(ctx, target, 1))), true); await ctx.intro(); if (!ctx.alive()) return; await PB.sayWord(target); await wait(1100); if (!ctx.alive()) return; round(); return; }
      var k = [2, 2, 3, 3, 4][Math.min(done, 4)];
      draw(shuffle([target].concat(others(ctx, target, k - 1))), false); await PB.sayWord(target);
    }
    async function choose(b, o) {
      if (locked || !ctx.alive()) return;
      if (o.w === target.w) {
        locked = true; b.classList.add('pop'); PB.sfx.pop(); PB.confetti(ctx.play); done = Math.min(done + 1, TOTAL - 1); ctx.markDots(done);
        slot.appendChild(PB.flash(o)); await PB.sayAfter(o); await wait(450); round();
      } else { b.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b.classList.remove('wob'); }, 500); if (!requeued[target.w]) { requeued[target.w] = 1; queue.push(target); } PB.sayWord(target); }
    }
    round();
  };

  /* ===== 2 · Lật thẻ: tìm hai thẻ cùng hình ===== */
  PB.games.g2 = function (ctx) {
    var N = Math.min(ctx.g.pairs, ctx.words.length), pairs = PB.pickDistinct(ctx.words, N), deck = shuffle(pairs.concat(pairs)), grid = el('div', 'pb-mgrid pbg-mgrid');
    ctx.play.append(grid, el('div', 'pb-slot')); ctx.setDots(N);
    var open = [], lock = false, matched = 1, sample = pairs[0], slot = ctx.play.lastChild;
    deck.forEach(function (w) {
      var isS = w.w === sample.w, b = el('button', 'pb-mcard' + (isS ? ' ok sample' : ''), '<span class="back" aria-hidden="true">?</span><span class="face"></span>');
      b.setAttribute('aria-label', 'thẻ úp'); var f = b.querySelector('.face'); f.appendChild(PB.actPic(w)); f.appendChild(el('small', null, PB.esc(w.w)));
      if (!isS) b.onclick = async function () {
        if (lock || b.classList.contains('up') || b.classList.contains('ok')) return;
        b.classList.add('up'); PB.sfx.pop(); PB.sayWord(w); open.push({ b: b, w: w });
        if (open.length === 2) {
          lock = true; var a = open[0], d = open[1]; open = [];
          if (a.w.w === d.w.w) {
            await wait(900); if (!ctx.alive()) return;
            a.b.classList.add('ok'); d.b.classList.add('ok'); matched++; ctx.markDots(matched - 1); PB.sfx.ok(); slot.innerHTML = ''; slot.appendChild(PB.flash(a.w));
            if (matched === N) { await wait(900); if (ctx.alive()) ctx.finish('Tìm đủ rồi!', 'Con nhớ được ' + (N - 1) + ' cặp hình.'); } else PB.sayAfter(a.w);
            lock = false;
          } else { await wait(1200); if (!ctx.alive()) return; a.b.classList.remove('up'); d.b.classList.remove('up'); lock = false; }
        }
      };
      grid.appendChild(b);
    });
    PB.setReplay(function () { PB.sayWord(sample); });
    ctx.intro().then(function () { if (ctx.alive()) PB.sayWord(sample); });
  };

  /* ===== 3 · Nói với Leo: nghe mẫu rồi nói lại (máy không chấm) ===== */
  PB.games.g3 = async function (ctx) {
    var TOTAL = ctx.g.rounds, queue = pick(ctx, TOTAL), done = 0, first = true;
    var say1 = el('div', 'pb-bubble'), pic = el('div', 'pbg-big'), row = el('div', 'pb-row'), area = el('div', 'pbg-micarea');
    ctx.play.append(say1, pic, area, row); ctx.setDots(TOTAL);
    async function round() {
      if (!ctx.alive()) return;
      var cur = queue.shift(); if (!cur) { ctx.finish('Con nói giỏi lắm!', 'Con đã nói theo bạn ' + (TOTAL - 1) + ' lần.'); return; }
      var s = PB.sentence(cur); pic.innerHTML = ''; pic.appendChild(PB.actPic(cur)); area.innerHTML = '';
      /* nhãn người nói lấy theo giọng thật (tester 25/12: ghi Leo mà giọng Bông) */
      var N = PB.aiNoi, UU = ['leo', 'huou', 'me2', 'anna', 'vu', 'bong', 'all'], h = s.q ? (N ? N(s.q, UU) : { text: s.q, who: 'leo' }) : null, d = N ? N(s.a, UU.filter(function (w) { return !h || w !== h.who; })) : { text: s.a, who: 'leo' };
      if (N && !d.who) d = N(s.a, UU);
      var ten = function (x) { return x.who && PB.WHO && PB.WHO[x.who] ? PB.WHO[x.who] + ': ' : '🔊 '; }, noi = function (x) { return x.who ? PB.playLine(x) : PB.speak(x.text); };
      PB.setReplay(async function () { if (h) await noi(h); await noi(d); });
      if (first) await ctx.intro(); if (!ctx.alive()) return;
      if (s.q) { say1.textContent = ten(h) + s.q; await noi(h); if (!ctx.alive()) return; }
      say1.textContent = ten(d) + s.a; await noi(d); if (!ctx.alive()) return;
      if (first) { first = false; await wait(700); round(); return; }
      say1.textContent = 'Con nói: ' + s.a; await PB.micTurn(ctx, area); if (!ctx.alive()) return;
      done = Math.min(done + 1, TOTAL - 1); ctx.markDots(done); PB.sfx.ok(); PB.confetti(ctx.play); await wait(500); round();
    }
    round();
  };

  /* ===== 5 · Kéo vào khung: nghe câu, kéo hình đúng vào chỗ trống ===== */
  PB.games.g5 = async function (ctx) {
    var TOTAL = ctx.g.rounds, queue = pick(ctx, TOTAL), done = 0, first = true, target, locked;
    var frame = el('div', 'pbg-frame'), gap = el('span', 'pbg-gap', '?'), txt = el('div', 'pbg-ftxt'), area = el('div', 'pbg-area'), row = el('div', 'pb-row'), rep = btn('🔊', 'Nghe');
    frame.append(txt, gap); row.appendChild(rep); ctx.play.append(frame, area, row); ctx.setDots(TOTAL);
    rep.onclick = function () { if (target) PB.speak(PB.sentence(target).both); };
    PB.setReplay(function () { if (target) PB.speak(PB.sentence(target).both); });
    function showText(w, filled) {
      var s = PB.sentence(w), t = [s.q, s.a].filter(function (x) { return x && new RegExp(w.w, 'i').test(x); })[0] || s.a;
      var parts = t.split(new RegExp('(' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i')); txt.innerHTML = '';
      parts.forEach(function (p) { if (p.toLowerCase() === w.w.toLowerCase()) { gap.textContent = filled ? w.w : '?'; gap.classList.toggle('filled', !!filled); txt.appendChild(gap); } else if (p) txt.appendChild(document.createTextNode(p)); });
      if (parts.length < 2) { txt.innerHTML = ''; txt.appendChild(document.createTextNode(t + ' ')); txt.appendChild(gap); gap.textContent = filled ? w.w : '?'; gap.classList.toggle('filled', !!filled); }
    }
    function drop(o, b) {
      if (locked) return;
      if (o.w === target.w) { locked = true; b.classList.add('pop'); showText(target, true); PB.sfx.ok(); PB.confetti(ctx.play); done = Math.min(done + 1, TOTAL - 1); ctx.markDots(done); PB.speak(PB.sentence(target).both).then(function () { return wait(450); }).then(round); }
      else { b.classList.add('wob'); PB.sfx.no(); setTimeout(function () { b.classList.remove('wob'); }, 500); PB.sayWord(target); }
    }
    async function round() {
      if (!ctx.alive()) return;
      if (!queue.length) { ctx.finish('Con giỏi quá!', 'Con kéo đúng ' + (TOTAL - 1) + ' hình vào khung.'); return; }
      target = queue.shift(); locked = false; area.innerHTML = ''; showText(target, false);
      var opts = shuffle([target].concat(others(ctx, target, first ? 1 : 2)));
      opts.forEach(function (o) {
        var b = opt(o, first ? (o.w === target.w ? 'sample' : 'dim') : '', true); area.appendChild(b);
        if (!first) PB.makeDrag(b, function (x, y) { var r = gap.getBoundingClientRect(); if (x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30) drop(o, b); else { b.classList.add('wob'); setTimeout(function () { b.classList.remove('wob'); }, 400); } }, function () { drop(o, b); });
      });
      if (first) { first = false; await ctx.intro(); if (!ctx.alive()) return; await PB.speak(PB.sentence(target).both); await wait(1000); if (!ctx.alive()) return; showText(target, true); await wait(900); round(); return; }
      await PB.speak(PB.sentence(target).both);
    }
    round();
  };

  /* ===== 6 · Bóng bí ẩn: nghe từ, chọn quả bóng bí ẩn, bóng nổ ra hình ===== */
  PB.games.g6 = async function (ctx) {
    var TOTAL = ctx.g.rounds, queue = pick(ctx, TOTAL), done = 0, first = true, target, locked;
    var area = el('div', 'pbg-area balloons'), slot = el('div', 'pb-slot'), row = el('div', 'pb-row'), rep = btn('🔊', 'Nghe');
    row.appendChild(rep); ctx.play.append(area, slot, row); ctx.setDots(TOTAL); rep.onclick = function () { if (target) PB.sayWord(target); }; PB.setReplay(function () { if (target) PB.sayWord(target); });
    async function round() {
      if (!ctx.alive()) return;
      if (!queue.length) { ctx.finish('Con đoán giỏi quá!', 'Con mở đúng ' + (TOTAL - 1) + ' quả bóng bí ẩn.'); return; }
      target = queue.shift(); locked = false; slot.innerHTML = ''; area.innerHTML = '';
      var opts = shuffle([target].concat(others(ctx, target, first ? 1 : 2))), cards = []; area.dataset.n = opts.length;
      opts.forEach(function (o, i) {
        var b = el('button', 'pbg-opt balloon mystery' + (first && o.w === target.w ? ' sample' : '')); b.type = 'button'; b.setAttribute('aria-label', 'bóng bí ẩn'); b.style.background = PB.pastel[(i + done + 2) % 6]; b.innerHTML = '<span class="q">?</span>'; b.style.animationDelay = (i * 0.4) + 's';
        if (!first) b.onclick = function () { reveal(b, o); }; area.appendChild(b); cards.push({ b: b, o: o });
      });
      if (first) { first = false; await ctx.intro(); if (!ctx.alive()) return; await PB.sayWord(target); await wait(700); var c = cards.filter(function (x) { return x.o.w === target.w; })[0]; pop(c.b, c.o); await wait(1300); if (ctx.alive()) round(); return; }
      await PB.sayWord(target);
    }
    function pop(b, o) { b.innerHTML = ''; b.classList.add('open'); b.appendChild(PB.actPic(o)); b.appendChild(el('small', null, PB.esc(o.w))); }
    async function reveal(b, o) {
      if (locked || b.classList.contains('open')) return;
      pop(b, o); PB.sfx.pop();
      if (o.w === target.w) { locked = true; PB.confetti(ctx.play); done = Math.min(done + 1, TOTAL - 1); ctx.markDots(done); PB.sfx.ok(); await PB.sayAfter(o); await wait(450); round(); }
      else { PB.sfx.no(); await PB.sayWord(o); if (ctx.alive()) PB.sayWord(target); }
    }
    round();
  };
  /* ---------- lượt "con nói": thu giọng con, phát lại giọng con, KHÔNG chấm đúng sai; không có mic thì chỉ chờ, im lặng ---------- */
  PB.micTurn = async function (ctx, host, ms) {
    ms = ms || 2800;
    var cue = el('div', 'pb-cue recording'); cue.dataset.at = '2'; cue.style.setProperty('--rec-ms', ms + 'ms');
    cue.innerHTML = '<span class="c c2"><b aria-hidden="true">🎤</b>Nói</span>'; host.appendChild(cue);
    var r = null; try { r = await PB.record(ms); } catch (e) { r = null; }
    cue.remove(); if (!ctx.alive()) return r;
    if (r && r.url && (r.heard === 'ok' || r.heard === 'quiet')) {
      var a = new Audio(r.url); PB.setCurAudio(a);
      await new Promise(function (res) { a.onended = res; a.onerror = res; a.play().catch(res); });
    }
    return r;
  };
})();
