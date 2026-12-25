/* Sinh data/vai.js: câu nào AI nói, TỆP giọng nào đúng người đó, tranh nào ĐÚNG và tranh nào được làm nhiễu.
   Nguồn phân vai: phan-vai-goc.json (tách từ Project, claude/DanhSach_Audio_PreB_1012.md, chị duyệt 10-12/12).
   Bảng tranh bên dưới soát bằng mắt trên 200 tranh cảnh + 105 tranh từ (25/12/2026). Đổi tranh hay đổi lời thì sửa ở đây rồi chạy: node cong-cu/vai-va-tranh/dung.js
   Luật: (1) nhãn người nói = chủ của giọng thật phát ra; giọng không hợp ai trong cảnh thì nhãn 📖 (ke); (2) chỉ bắt chạm khi có ĐÚNG MỘT tranh khớp câu;
   không có tranh khớp thì nghe và nói theo; (3) hai tranh cùng nghĩa hoặc cùng cảnh không bao giờ đứng chung một lượt. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'); global.window = global;
for (const f of fs.readdirSync(R + '/data')) if (f.endsWith('.js') && !['yt-all.js', 'vai.js'].includes(f)) require(R + '/data/' + f);
const C = PBD.common, VG = require('./phan-vai-goc.json'), MA = { 'Bông': 'bong', Leo: 'leo', Anna: 'anna', 'Vũ': 'vu', 'mẹ': 'me2', 'ông': 'ong', 'bà': 'ba', Puppy: 'puppy', 'cô Hươu': 'huou', 'đồng thanh': 'all' };
const nk = t => String(t).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(), nx = t => String(t).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z'!?. ]/g, ' ').replace(/\s+/g, ' ').trim();
const loi = [], tep = {}, cau = {};
/* kho giọng theo người: 'leo|hello boy' (bỏ dấu câu) và 'leo|hello boy?' (giữ dấu câu, ưu tiên) */
function them(who, text, p) { if (!fs.existsSync(R + '/media/' + p)) { loi.push('thiếu tệp ' + p); return; } tep[p] = who; for (const k of [who + '|' + nx(text), who + '|' + nk(text)]) if (!cau[k]) cau[k] = p; }
for (const k in VG) if (C.clips[k] && !VG[k].trung && !/bìa/.test(k)) them(MA[VG[k].vai], VG[k].cau, C.clips[k]);
for (const k in VG) if (C.clips[k] && !VG[k].trung && /bìa/.test(k)) them(MA[VG[k].vai], VG[k].cau, C.clips[k]);
/* truyện khung st_ và câu mẫu fr_: đo giọng 25/12, tất cả là giọng Bông (Leda) */
for (const u in PBD.units) for (const l of (PBD.units[u].story || { lines: [] }).lines) if (l.clip && C.clips[l.clip]) them('bong', l.text, C.clips[l.clip]);
const LEO_QA = /^(where|is|are|how|what|apple)/;
for (const k in C.audio) { const p = C.audio[k], b = p.split('/').pop(); if (tep[p]) continue; if (/^fr_/.test(b)) them('bong', k, p); else if (/^qa_/.test(b)) them(/^(at_home|i_like|i_m|it_s_a|look|three|nice)/.test(b.slice(3)) || !LEO_QA.test(k) ? 'bong' : 'leo', k, p); }
for (const [k, w] of [['are you a boy', 'huou'], ['are you a girl', 'huou'], ['how are you', 'huou'], ['how many', 'huou'], ['good morning', 'huou'], ['what colour is it', 'me2']]) if (C.audio[k]) them(w, k, C.audio[k]);
/* Unit 11 (màu sắc) có bộ tệp riêng: mẹ hỏi, Bông đáp */
for (const [w, k, t] of [['me2', 'bb11_q_red', 'Red?'], ['bong', 'bb11_yes_red', 'Yes! Red and red!'], ['me2', 'bb11_q_blue', 'Blue?'], ['bong', 'bb11_no_green', "No! It's green!"], ['me2', 'bb11_q_pink', 'Pink?'], ['bong', 'bb11_no_orange', "No! It's orange!"], ['bong', 'bb11_white_puppy', 'White? Look! Puppy!'],
  ['bong', 'rd11_red_yellow', 'Red and yellow...'], ['bong', 'rd11_blue_yellow', 'Blue and yellow...'], ['bong', 'rd11_red_white', 'Red and white...'], ['bong', 'rd11_see_puppy', 'I see Puppy! What colour is Puppy?'], ['me2', 'rd11_bath', 'Red, yellow, green, pink! Bath, Puppy!']]) if (C.clips['U11:' + k]) them(w, t, C.clips['U11:' + k]);
for (const m of ['red', 'blue', 'yellow', 'green', 'pink', 'orange', 'black', 'white']) if (C.audio["it's " + m]) them('bong', "it's " + m, C.audio["it's " + m]);
for (const w in C.wt) if (C.wt[w].snd) them('huou', w, C.wt[w].snd);
/* giọng thu bổ sung cho truyện khung (thu-giong.json → thu_giong.py): có tệp thì câu về đúng vai, chưa có thì tạm để 📖 */
const THEM = require('./thu-giong.json'); for (const x of THEM) if (fs.existsSync(R + '/media/' + x.tep)) them(x.vai, x.cau, x.tep);
const T = (who, text) => cau[who + '|' + nx(text)] || cau[who + '|' + nk(text)] || null;
const goc = (loai, n, tr, i) => { const k = `PB-${loai}-${n}-${tr}-${i}`, r = VG[k]; if (!r) return null; const id = r.trung || k; return { who: MA[r.vai], cau: r.cau, p: C.clips[id] || C.clips[k] || T(MA[r.vai], r.cau) }; };

/* ---------- big book: từng trang, từng dòng đúng tệp ---------- */
const S2 = { O: '00' }; for (let i = 1; i <= 12; i++) S2['U' + i] = String(i).padStart(2, '0');
const trang = {}, khung = {}, nguoi = {};
/* big book và reader Unit 11 chỉ xuất hiện trong ngày ôn và Unit 12 */
for (let t = 1; t <= 8; t++) { const g = []; let i = 1, x; while ((x = goc('BB', '11', t, i++))) g.push(x); const im = `pre-b/u11/bb/p${t}.webp`; trang[im] = g.map(x => x.p); nguoi[im] = g.map(x => x.who); g.forEach(x => x.p || loi.push('U11 bb thiếu giọng ' + x.cau)); }
for (let t = 1; t <= 10; t++) { const g = []; let i = 1, x; while ((x = goc('RD', '11', t, i++))) g.push([x.who, x.cau, x.p]); khung[`pre-b/u11/rd/f${t}.webp`] = g; g.forEach(x => x[2] || loi.push('U11 rd thiếu giọng ' + x[1])); }
for (const u in PBD.units) { const bb = PBD.units[u].bigbook, rd = PBD.units[u].reader; if (!S2[u]) continue;
  for (const pg of (bb || { pages: [] }).pages) { const tr = pg.img.match(/p(\d+)\.webp/)[1];
    trang[pg.img] = pg.lines.map((l, i) => { const g = goc('BB', S2[u], tr, i + 1); if (g && nk(g.cau) === nk(l.text)) { if (g.who !== l.who) loi.push(`vai khác bảng: ${pg.img} ${l.text} ${l.who}/${g.who}`); if (g.p) return g.p; }
      const p = T(l.who, l.text) || C.clips[l.clip] || (l.who === 'puppy' && T('puppy', 'Woof!')); if (!p) loi.push(`chưa có giọng ${l.who}: ${pg.img} «${l.text}»`); return p || null; }); }
  for (const f of (rd || { frames: [] }).frames) { const tr = f.img.match(/f(\d+)\.webp/)[1], out = []; let i = 1, g;
    while ((g = goc('RD', S2[u], tr, i++))) out.push([g.who, g.cau, g.p]);
    if (nk(out.map(x => x[1]).join(' ')) !== nk(f.text)) loi.push(`lời reader lệch bảng: ${f.img} «${f.text}» / «${out.map(x => x[1]).join(' ')}»`);
    for (const x of out) if (!x[2]) { x[2] = T(x[0], x[1]); if (!x[2]) loi.push(`chưa có giọng ${x[0]}: ${f.img} «${x[1]}»`); }
    khung[f.img] = out; } }

/* ---------- tranh đúng / nhiễu cho reader và big book ----------
   khung số: [tranh nhiễu]; không có tên trong bảng = không bắt chạm, chỉ nghe và nói theo */
const RD = {
  o: { 1: [2, 3, 4], 2: [1, 3, 4], 3: [1, 2, 4], 4: [1, 2, 3], 8: [2, 4] },
  u1: { 1: [2, 3, 4], 2: [1, 6], 3: [1, 4], 4: [1, 3], 5: [1, 3], 8: [1, 3] },
  u2: { 1: [3, 5], 2: [5, 7], 3: [1, 5], 4: [5, 7], 5: [1, 3], 6: [2, 7], 7: [1, 5], 8: [1, 6] },
  u3: { 1: [4, 7], 2: [4, 5], 3: [4, 7], 4: [1, 7], 5: [2, 7], 6: [2, 4], 7: [1, 4], 8: [1, 4] },
  u4: { 1: [5, 7], 2: [5, 7], 3: [5, 6], 4: [1, 6], 5: [1, 3], 6: [4, 5], 7: [1, 5], 8: [1, 5] },
  u5: { 1: [2, 3], 2: [1, 6], 3: [1, 6], 4: [3, 5], 5: [1, 3], 6: [1, 3], 7: [3, 6], 8: [2, 3] },
  u6: { 2: [4, 6], 4: [2, 6], 6: [2, 4], 8: [2, 4] },
  u7: { 1: [2, 4], 2: [1, 4], 3: [1, 4], 4: [1, 3], 6: [1, 3], 7: [1, 3], 8: [1, 3] },
  u8: { 1: [3, 4], 2: [3, 6], 3: [1, 4], 4: [1, 6], 5: [2, 4], 6: [1, 4], 8: [1, 3] },
  u9: { 1: [2, 6], 2: [1, 4], 3: [2, 4], 4: [1, 2], 6: [2, 4], 7: [1, 8], 8: [1, 7], 9: [4, 7], 10: [4, 7] },
  u10: { 1: [4, 5], 2: [4, 5], 3: [1, 4], 4: [1, 5], 5: [1, 4], 6: [2, 4], 7: [2, 4], 8: [4, 5], 9: [5, 6], 10: [3, 4] },
  u11: { 1: [6, 8], 2: [6, 8], 3: [6, 8], 4: [6, 8], 5: [1, 8], 6: [4, 8], 7: [5, 6], 8: [4, 6], 9: [1, 6], 10: [1, 6] },
  u12: { 1: [5, 8], 2: [5, 8], 3: [5, 8], 4: [5, 8], 5: [1, 8], 6: [5, 8], 8: [1, 5], 9: [5, 8], 10: [1, 5] } };
/* big book: trang: [dòng để hỏi (từ 0), [tranh nhiễu]] */
const BB = {
  u1: { 1: [0, [4, 8]], 3: [0, [1, 8]], 4: [0, [1, 3]], 6: [0, [7, 8]], 7: [0, [1, 8]], 8: [0, [6, 7]] },
  u2: { 1: [1, [3, 5]], 2: [1, [3, 7]], 3: [1, [1, 5]], 4: [1, [1, 5]], 5: [1, [1, 3]], 6: [1, [1, 3]], 7: [1, [1, 5]], 8: [1, [1, 5]] },
  u3: { 1: [1, [3, 5]], 2: [1, [1, 5]], 3: [1, [1, 5]], 4: [1, [1, 6]], 5: [1, [2, 6]], 6: [1, [2, 5]], 7: [1, [1, 3]], 8: [0, [2, 5]] },
  u4: { 1: [1, [5, 7]], 2: [1, [5, 7]], 3: [1, [5, 7]], 4: [1, [2, 5]], 5: [1, [1, 7]], 6: [1, [5, 7]], 7: [1, [2, 5]], 8: [0, [6, 7]] },
  u5: { 1: [1, [2, 3]], 2: [1, [1, 4]], 3: [1, [1, 2]], 4: [1, [1, 2]], 6: [1, [1, 2]], 7: [0, [2, 3]], 8: [0, [2, 3]] },
  u6: { 2: [1, [3, 4]], 3: [1, [2, 4]], 4: [1, [2, 3]], 5: [0, [2, 8]], 7: [0, [2, 4]], 8: [0, [2, 5]] },
  u7: { 1: [1, [3, 5]], 2: [1, [5, 8]], 3: [1, [5, 8]], 4: [1, [1, 5]], 5: [1, [1, 8]], 6: [1, [1, 8]], 8: [0, [1, 5]] },
  u8: { 1: [1, [2, 6]], 2: [1, [4, 5]], 3: [1, [5, 6]], 4: [1, [2, 5]], 5: [1, [3, 6]], 6: [1, [4, 5]], 8: [0, [4, 6]] },
  u9: { 1: [0, [3, 5]], 3: [0, [1, 5]], 5: [0, [1, 3]], 6: [0, [1, 3]], 7: [0, [1, 5]], 8: [0, [1, 5]] },
  u10: { 1: [1, [4, 5]], 2: [1, [3, 5]], 3: [1, [1, 4]], 4: [1, [1, 3]], 5: [1, [1, 4]], 6: [1, [1, 4]], 8: [0, [1, 4]] },
  u12: { 1: [1, [5, 8]], 2: [1, [5, 6]], 3: [1, [5, 6]], 4: [1, [5, 6]], 5: [1, [1, 6]], 6: [1, [1, 5]], 8: [0, [1, 6]] } };
const hoi = {}; for (const u in RD) for (const n in RD[u]) hoi[`pre-b/${u}/rd/f${n}.webp`] = { o: RD[u][n].map(x => `pre-b/${u}/rd/f${x}.webp`) };
for (const u in BB) for (const n in BB[u]) hoi[`pre-b/${u}/bb/p${n}.webp`] = { i: BB[u][n][0], o: BB[u][n][1].map(x => `pre-b/${u}/bb/p${x}.webp`) };

/* ---------- truyện khung: vai, giọng, tranh ----------
   mỗi dòng: [vai, tranh đúng, tranh nhiễu…]; tranh: 'o:f1' reader, 'u1:p6' big book, 'girl' thẻ từ.
   vai 'ke' = 📖 người kể (đang dùng giọng Bông nhưng câu không phải lời Bông; đủ danh sách cần thu ở cuối).
   Chỉ có tranh, không có nhiễu = hiện tranh, nghe và nói theo. Chỉ có vai = không tranh. */
const HI = (n) => ['puppy', 'o:f' + n, ...[1, 2, 3, 4].filter(x => x !== n).slice(0, 2).map(x => 'o:f' + x)], LEOCHAO = ['bong', 'u1:f2', 'u1:f3', 'u1:f4'];
const TR = {
  O: [HI(1), HI(2), HI(3), ['huou', 'look', 'clap', 'dance'], ['huou', 'listen', 'clap', 'dance'], ['bong', 'clap', 'sing', 'listen'], ['huou', 'sing', 'clap', 'listen'], ['huou', 'dance', 'clap', 'look'], ['ke>leo', 'bye-bye', 'clap', 'listen'], ['bong'], ['ke>leo', 'bye-bye']],
  U1: [HI(1), ['bong', 'u1:f1', 'u1:f2', 'u1:f4'], ['leo', 'friend', 'teacher', 'clap'], ['bong', 'yes', 'no', 'dance'], ['bong', 'girl', 'boy', 'teacher'], ['leo>vu', 'no', 'yes', 'clap'], ['ke>vu', 'boy', 'girl', 'teacher'], ['bong', 'u1:f4', 'u1:f1', 'u1:f3'], ['ke>huou'], ['all', 'u1:p6', 'u1:p7', 'u1:p8'], ['leo', 'u1:p7', 'u1:p8', 'u1:p1'], ['ke>vu', 'goodbye', 'clap', 'sing']],
  U2: [HI(3), LEOCHAO, ['bong', 'name', 'cake', 'sing'], ['bong', 'girl', 'boy', 'teacher'], ['bong', 'u2:p2'], ['ke>vu', 'three', 'cake', 'sing'], ['bong', 'four', 'cake', 'listen'], ['leo', 'five', 'cake', 'sing'], ['bong', 'u2:f7'], ['bong', 'u2:f8', 'u2:f5', 'u2:p7'], ['bong', 'clap', 'name', 'dance'], ['bong', 'u2:f7'], ['bong', 'u2:f8', 'u2:f1', 'u2:p3']],
  U3: [['bong', 'girl', 'boy', 'teacher'], ['bong', 'mommy', 'grandpa', 'baby'], ['bong', 'daddy', 'grandma', 'baby'], ['bong', 'brother', 'mommy', 'grandpa'], ['bong', 'sister', 'daddy', 'grandma'], ['bong', 'baby', 'grandma', 'daddy'], ['bong', 'grandma', 'daddy', 'baby'], ['bong', 'grandpa', 'mommy', 'baby'], ['bong', 'family', 'grandma', 'baby']],
  U4: [LEOCHAO, ['huou', 'head', 'nose', 'feet'], ['leo', 'eyes', 'feet', 'hands'], ['ke>vu', 'nose', 'ears', 'feet'], ['leo', 'ears', 'mouth', 'feet'], ['anna', 'mouth', 'ears', 'feet'], ['huou', 'hands', 'nose', 'mouth'], ['leo', 'feet', 'head', 'mouth'], ['ke>huou']],
  U5: [['bong'], ['puppy', 'u5:f2', 'u5:f1', 'u5:f6'], ['bong'], ['bong', 'happy', 'sad', 'angry'], LEOCHAO, ['bong', 'angry', 'happy', 'sleepy'], ['leo'], ['bong', 'u5:p6', 'u5:p1', 'u5:p2'], ['bong', 'nose', 'ears', 'feet'], ['puppy', 'u5:f5', 'u5:f1', 'u5:f3'], ['puppy', 'u5:f6', 'u5:f1', 'u5:f3'], ['ke>me2', 'bed', 'happy', 'smile']],
  U6: [['ke>huou'], ['huou'], ['bong', 'bag', 'book', 'pen'], ['leo', 'u6:f4', 'u6:f2', 'u6:f6'], ['bong', 'pen', 'bag', 'desk'], ['bong'], ['bong', 'pencil', 'bag', 'book'], ['leo'], ['bong', 'ruler', 'bag', 'book'], ['bong'], ['bong', 'pencil', 'bag', 'desk'], ['huou'], ['bong', 'desk', 'bag', 'book'], ['ke>huou']],
  U7: [['me2', 'u7:f5'], ['me2', 'u7:f1', 'u7:f2', 'u7:f4'], ['bong'], ['me2', 'u7:f2', 'u7:f1', 'u7:f4'], ['bong'], ['ke>me2', 'u7:f3', 'u7:f1', 'u7:f4'], ['bong'], ['me2', 'u7:f4', 'u7:f1', 'u7:f3'], ['bong'], ['ke>huou'], ['me2', 'u7:p5', 'u7:f1', 'u7:f4'], ['bong'], ['ke>me2', 'u7:p6', 'u7:f1', 'u7:f2'], ['bong'], ['ke>me2', 'u7:p8', 'u7:f1', 'u7:f4'], ['bong'], ['ke>huou', 'u7:p8'], ['bong'], ['bong']],
  U8: [['bong', 'grandpa', 'baby', 'mommy'], ['ke>huou', 'u8:f3', 'u8:f1', 'u8:f4'], ['bong', 'cat', 'bird', 'horse'], ['puppy'], ['bong', 'dog', 'fish', 'duck'], ['ke>huou', 'u8:f2', 'u8:f3', 'u8:f4'], ['bong', 'bird', 'frog', 'cat'], ['ke>huou', 'u8:f1', 'u8:f4', 'u8:f6'], ['bong', 'fish', 'horse', 'rabbit'], ['leo'], ['bong', 'duck', 'cat', 'horse'], ['ke>huou', 'u8:f5', 'u8:f1', 'u8:f4'], ['bong', 'frog', 'bird', 'dog'], ['ke>huou', 'u8:f4', 'u8:f1', 'u8:f6'], ['bong', 'horse', 'duck', 'fish'], ['ke>huou', 'u8:f6', 'u8:f1', 'u8:f4'], ['bong', 'rabbit', 'cat', 'fish'], ['bong', 'happy', 'sad', 'angry'], ['ke>ong', 'grandpa']],
  U9: [['bong'], ['bong', 'apple', 'banana', 'milk'], ['bong', 'u9:f2', 'u9:f1', 'u9:f4'], ['bong', 'u9:f1', 'u9:f2', 'u9:f6'], ['bong', 'u9:f3', 'u9:f2', 'u9:f7'], ['ke>me2'], ['bong', 'juice', 'apple', 'rice'], ['ke>me2'], ['bong'], ['ke>me2', 'u9:p5', 'u9:p1', 'u9:p3'], ['bong'], ['bong', 'cake', 'apple', 'rice'], ['ke>me2']],
  U10: [['bong', 'look', 'clap', 'dance'], ['bong'], ['bong', 'sunny', 'rainy', 'windy'], ['bong', 'u10:f2', 'u10:f4', 'u10:f5'], ['puppy', 'u9:f7', 'u9:f1', 'u9:f2'], ['leo', 'sunny', 'rainy', 'cold'], ['bong'], ['bong', 'u10:f3', 'u10:f1', 'u10:f4'], ['bong'], ['bong', 'u10:f5', 'u10:f1', 'u10:f4'], ['ke>huou', 'windy'], ['bong', 'u10:f4', 'u10:f1', 'u10:f5'], ['bong'], ['bong', 'u10:p6', 'u10:p1', 'u10:p4'], ['bong', 'u9:f3', 'u9:f2', 'u9:f7'], ['ke>me2']],
  U12: [['bong', 'u5:f7', 'ball', 'toy'], ['bong', 'ball', 'u5:f7', 'toy'], ['bong'], ['bong', 'u12:f1', 'u12:p5', 'u12:p6'], ['bong', 'u12:f2', 'u12:p5', 'u12:p6'], ['bong', 'u12:f3', 'u12:p5', 'u12:p6'], ['bong', 'u12:p2', 'u12:p5', 'u12:p8'], ['bong', 'u12:p1', 'u12:p5', 'u12:p6'], ['bong'], ['leo', 'u12:p6'], ['all', 'u12:p1'], ['ke>leo']] };
/* câu truyện không hợp người nói: đổi lời (Bông không tự gọi tên mình) */
const LOI = { U3: { 8: 'This is my family!' } };
const pic = x => { if (!x) return null; const m = x.match(/^([ou]\d*):([pf])(\d+)$/), p = m ? `pre-b/${m[1]}/${m[2] === 'p' ? 'bb' : 'rd'}/${m[2]}${m[3]}.webp` : (C.wt[x] || {}).act; if (!p || !fs.existsSync(R + '/media/' + p)) loi.push('thiếu tranh ' + x); return p; };
const truyen = {}, thu = [];
for (const u in TR) { const L = PBD.units[u].story.lines; if (L.length !== TR[u].length) loi.push(`${u}: ${L.length} câu, bảng có ${TR[u].length}`);
  truyen[u] = TR[u].map(([w0, r, ...o], i) => { const l = L[i], doi = (typeof w0 === 'string' ? w0 : '').split('>'), loi_ = (LOI[u] || {})[i] || l.text; let w = doi[0]; if (doi[1]) w = T(doi[1], loi_) ? doi[1] : doi[0];
    const p = w === 'ke' ? (C.clips[l.clip] || T('bong', l.text)) : T(w, loi_) || null; if (!p) loi.push(`chưa có giọng ${w}: truyện ${u} «${l.text}»`); if (w === 'ke') thu.push(`${u} «${l.text}»`);
    const q = { w, p }; if (loi_ !== l.text) q.t = loi_; if (r) { q.r = pic(r); if (C.wt[r]) q.v = r; } if (o.length) q.o = o.map(pic); if (q.o && new Set([q.r, ...q.o]).size !== 3) loi.push(`trùng tranh ${u} ${l.text}`); return q; }); }
fs.writeFileSync(R + '/data/vai.js', '/* sinh bởi cong-cu/vai-va-tranh/dung.js, đừng sửa tay */\nwindow.PBD=window.PBD||{units:{}};PBD.vai=' + JSON.stringify({ tep, cau, trang, nguoi, khung, hoi, truyen }) + ';\n');
console.log('LỖI', loi.length); loi.forEach(x => console.log(' -', x)); console.log('Câu đang phải để người kể đọc, nên thu giọng riêng:', thu.length); console.log(thu.join(' · '));
