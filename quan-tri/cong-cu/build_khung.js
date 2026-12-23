// Sinh quan-tri/khung.js (30 buổi dạy của Pre B) từ data/*.js và js/pb-weeks.js. Chạy ở gốc repo: node quan-tri/cong-cu/build_khung.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext('window.PB = window.PB || {};', ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'pb-weeks.js'), 'utf8'), ctx);
fs.readdirSync(path.join(root, 'data')).filter(f => /^(o|u\d+|r\d)\.js$/.test(f)).forEach(f => {
  try { vm.runInContext(fs.readFileSync(path.join(root, 'data', f), 'utf8'), ctx); } catch (e) { console.warn('bỏ qua', f, e.message); }
});
const WEEKS = ctx.PB.WEEKS, UN = (ctx.PBD || { units: {} }).units;
const short = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const buoi = [];
WEEKS.forEach((w, i) => {
  const U = UN[w.id], S = (U && U.lop && U.lop.sessions) || {}, dk = U && U.days ? Object.keys(U.days).map(Number).filter(x => x < 900).sort((a, b) => a - b) : [];
  [1, 2].forEach(h => {
    const n = 2 * i + h, se = S[String(n)] || {};
    const days = dk.length >= 4 ? (h === 1 ? dk.slice(0, 2) : dk.slice(2, 4)) : (h === 1 ? [4 * i + 1, 4 * i + 2] : [4 * i + 3, 4 * i + 4]);
    buoi.push({ n, tuan: i + 1, u: w.id, vai: se.tag || (h === 1 ? 'Buổi lẻ' : 'Buổi chẵn'),
      t: short(w.id + ' · ' + w.en + ' – ' + w.vn + (se.focus ? ' · ' + se.focus : ''), 130), days });
  });
});
const bad = buoi.filter(b => !b.days.length || b.days.some(d => !(d >= 1 && d <= 60)));
if (buoi.length !== 30 || bad.length) { console.error('Khung lỗi', buoi.length, bad); process.exit(1); }
fs.writeFileSync(path.join(root, 'quan-tri', 'khung.js'), '/* sinh bởi cong-cu/build_khung.js, đừng sửa tay */\nwindow.KHUNG = ' + JSON.stringify({ pb: buoi }) + ';\n');
console.log('Pre B: ' + buoi.length + ' buổi; ngày web ' + buoi[0].days + ' … ' + buoi[29].days);
