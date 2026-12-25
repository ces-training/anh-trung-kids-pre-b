/* Pre B · nạp dữ liệu một tuần: data/common.js + data/<unit>.js (thẻ script, mở thẳng từ file được), ghép thành PB.unit. */
(function () {
  'use strict';
  var PB = window.PB;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('không nạp được ' + src)); };
      document.head.appendChild(s);
    });
  }
  function khoa(t, giu) { return String(t).toLowerCase().replace(/[’]/g, "'").replace(giu ? /[^a-z'!?. ]/g : /[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* tệp giọng của đúng người `who` đọc câu `text`; không có thì null */
  PB.giongCua = function (who, text) { var c = window.PBD.vai && window.PBD.vai.cau; return c ? c[who + '|' + khoa(text, 1)] || c[who + '|' + khoa(text)] || null : null; };
  /* tìm người nói thật cho một câu: thử lần lượt theo `uu`; trả {who, text, path}. Nhãn trên màn hình luôn lấy từ đây nên không lệch với tiếng. */
  PB.aiNoi = function (text, uu) {
    for (var i = 0; i < uu.length; i++) { var p = PB.giongCua(uu[i], text); if (p) return { who: uu[i], text: text, path: p }; }
    return { who: null, text: text };
  };
  /* gắn tệp giọng, vai và tranh vào big book, reader, truyện khung của mọi tuần đã nạp */
  PB.apVai = function () {
    var V = window.PBD.vai; if (!V) return;
    (function di(o) {
      if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(di); return; }
      if (o.img && o.lines && V.trang[o.img]) o.lines.forEach(function (l, i) { if (V.trang[o.img][i]) l.path = V.trang[o.img][i]; if (V.nguoi && V.nguoi[o.img]) l.who = V.nguoi[o.img][i] || l.who; });
      else if (o.img && o.text && !o.lines && V.khung[o.img]) o.parts = V.khung[o.img];
      Object.keys(o).forEach(function (k) { if (k !== 'parts') di(o[k]); });
    })(window.PBD.units);
    Object.keys(V.truyen).forEach(function (u) {
      var s = window.PBD.units[u] && window.PBD.units[u].story; if (!s) return;
      s.lines.forEach(function (l, i) { var t = V.truyen[u][i]; if (t) { l.who = t.w; l.path = t.p; l.tr = t; if (t.t) l.text = t.t; } });
    });
  };
  PB.loadUnitG = async function (u) {
    var R = window.PB_ROOT || '';
    await loadScript(R + 'data/common.js?v=2512');
    await loadScript(R + 'data/' + u.toLowerCase() + '.js?v=2512');
    /* bảng độ giống nhau của các tranh cảnh (không bắt buộc: thiếu thì tranh nhiễu chọn ngẫu nhiên như cũ) */
    try { await loadScript(R + 'data/sim.js?v=2412b'); } catch (e) { /* bỏ qua */ }
    /* ai nói câu nào, tệp giọng đúng người, tranh đúng và tranh nhiễu (sinh bởi cong-cu/vai-va-tranh/dung.js) */
    try { await loadScript(R + 'data/vai.js?v=2512c'); PB.apVai(); } catch (e) { /* thiếu bảng thì chạy như cũ */ }
    /* giọng Cô Hươu tiếng Việt và lời giới thiệu bài: thiếu file này thì web vẫn chạy, câu Việt dùng giọng máy */
    try { await loadScript(R + 'data/vi.js?v=2412'); PB.viAudio = (window.PBD.vi && window.PBD.vi.lines) || null; PB.gtb = (window.PBD.vi && window.PBD.vi.gtb) || {}; }
    catch (e) { PB.viAudio = null; PB.gtb = {}; }
    var d = window.PBD.units[u], C = window.PBD.common;
    if (!d) throw new Error('thiếu dữ liệu ' + u);
    PB.unit = Object.assign({}, d, { wt: C.wt, clips: C.clips, audio: C.audio, cloze: C.cloze || {}, audioReady: true, actReady: true, unit: u });
    return PB.unit;
  };
})();
