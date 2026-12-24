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
  PB.loadUnitG = async function (u) {
    var R = window.PB_ROOT || '';
    await loadScript(R + 'data/common.js?v=2412d');
    await loadScript(R + 'data/' + u.toLowerCase() + '.js?v=2412d');
    /* bảng độ giống nhau của các tranh cảnh (không bắt buộc: thiếu thì tranh nhiễu chọn ngẫu nhiên như cũ) */
    try { await loadScript(R + 'data/sim.js?v=2412b'); } catch (e) { /* bỏ qua */ }
    /* giọng Cô Hươu tiếng Việt và lời giới thiệu bài: thiếu file này thì web vẫn chạy, câu Việt dùng giọng máy */
    try { await loadScript(R + 'data/vi.js?v=2412'); PB.viAudio = (window.PBD.vi && window.PBD.vi.lines) || null; PB.gtb = (window.PBD.vi && window.PBD.vi.gtb) || {}; }
    catch (e) { PB.viAudio = null; PB.gtb = {}; }
    var d = window.PBD.units[u], C = window.PBD.common;
    if (!d) throw new Error('thiếu dữ liệu ' + u);
    PB.unit = Object.assign({}, d, { wt: C.wt, clips: C.clips, audio: C.audio, cloze: C.cloze || {}, audioReady: true, actReady: true, unit: u });
    return PB.unit;
  };
})();
