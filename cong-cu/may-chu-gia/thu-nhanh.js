'use strict';
const { MayChu } = require('./mock'); const assert = require('assert');
/* PIN và mật khẩu thử sinh ngẫu nhiên mỗi lần chạy (chỉ sống trong bộ nhớ), không có giá trị thật nào trong kho */
const rnd = () => Math.random().toString(36).slice(2, 10);
const PIN = String(100000 + Math.floor(Math.random() * 900000)), MK = 'Tn-' + rnd(), MK2 = 'Tn-' + rnd();
const m = new MayChu(); m.datCaiDat('pin_khoa', PIN);
const ok = (r, msg) => { assert(r && r.ok, msg + ' → ' + JSON.stringify(r)); return r; };
ok(m.goi({ action: 'ping' }), 'ping');
// quản trị đầu tiên
let r = m.goi({ action: 'qt_tk_dau', pin: '0000', ten_dn: 'co.duyen', ho_ten: 'Cô Duyên', p: MK }, true); assert(!r.ok);
r = ok(m.goi({ action: 'qt_tk_dau', pin: PIN, ten_dn: 'co.duyen', ho_ten: 'Cô Duyên', p: MK }, true), 'tk_dau');
const tok = r.tok;
r = m.goi({ action: 'qt_tk_dau', pin: PIN, ten_dn: 'x.yz', ho_ten: 'X', p: MK }, true); assert(!r.ok, 'không tạo được lần hai');
r = ok(m.goi({ action: 'qt_dn', u: 'co.duyen', p: MK }, true), 'dn');
// lớp, con
let lh = ok(m.goi({ action: 'qt_lh_luu', tok, ten: 'Lớp Sáng T7', lich: 'T7 9h', khai_giang: '2027-01-09' }, true), 'lh');
let ks = ok(m.goi({ action: 'qt_kids_them', tok, lh: lh.id, ten: ['Bi', 'Su'] }, true), 'kids'); assert(ks.kids.length === 2);
const [bi, su] = ks.kids;
// con
r = ok(m.goi({ action: 'con_link', k: bi.link }), 'con_link'); assert(r.id === bi.id);
r = m.goi({ action: 'con_link', k: 'saisaisai1' }); assert(!r.ok && r.link);
r = m.goi({ action: 'tai', k: bi.id }); assert(!r.ok, 'id không đủ');
r = ok(m.goi({ action: 'tai', k: bi.link, today: '2027-01-10' }), 'tai'); assert(r.v === 0);
r = ok(m.goi({ action: 'luu', k: bi.link, base: 0, data: JSON.stringify({ a: 1 }), t: 1, web: 7, vi: 7, ngay: 4, tuan: { O: 4, U1: 1 }, today: '2027-01-10' }, true), 'luu'); assert(r.v === 1);
r = m.goi({ action: 'luu', k: bi.link, base: 0, data: '{}', t: 2 }, true); assert(r.xung && r.v === 1 && r.data === '{"a":1}', 'xung đột trả bản mới');
// admin xem
r = ok(m.goi({ action: 'qt_tai', tok }, true), 'qt_tai'); const kb = r.kids.find(k => k.id === bi.id);
assert(kb.web === 7 && kb.ngay === 4 && kb.tuan.U1 === 1 && kb.cuoi === '2027-01-10' && kb.link === bi.link, JSON.stringify(kb));
// thưởng sao + đổi quà
ok(m.goi({ action: 'qt_award', tok, ids: bi.id + ',' + su.id, n: 3, why: 'Giỏi' }, true), 'award');
r = ok(m.goi({ action: 'zoomsao', k: bi.link }), 'zoomsao'); assert(r.sao === 3);
ok(m.goi({ action: 'redeem', k: bi.link, code: 'PB-1', item: 'g1', itemName: 'Gấu bông', cost: 60 }, true), 'redeem');
r = ok(m.goi({ action: 'orders', k: bi.link }), 'orders'); assert(r.orders[0].status === 'cho');
ok(m.goi({ action: 'qt_order', tok, code: 'PB-1', st: 'duyet', note: 'OK' }, true), 'order');
r = ok(m.goi({ action: 'orders', k: bi.link }), 'orders2'); assert(r.orders[0].status === 'duyet' && r.orders[0].note === 'OK');
// điểm danh + ghi chú + bảng
ok(m.goi({ action: 'qt_buoi', tok, buoi: 1, lh: lh.id, ngay: '2027-01-09', da_day: 1, ghi_chu: 'Học tốt', rows: [{ kid: bi.id, cm: 'c', tg: 3, en: 2, zh: 2, bt: 3, note: '' }] }, true), 'buoi');
ok(m.goi({ action: 'qt_gc_them', tok, kid: bi.id, buoi: 1, loai: 'tien_bo', noi_dung: 'Nói to hơn', chia_se: 1 }, true), 'gc');
r = ok(m.goi({ action: 'bang', k: bi.link }), 'bang'); assert(r.da_day.includes(1) && r.gc.length === 1 && r.sao_co === 3 && r.buoi.length === 1 && r.tuan.O === 4, JSON.stringify(r));
// link đổi
const nl = ok(m.goi({ action: 'qt_link', tok, ids: bi.id }, true), 'link').kids[0].link; assert(nl !== bi.link);
assert(!m.goi({ action: 'con_link', k: bi.link }).ok, 'link cũ hết dùng');
// không có token
assert(!m.goi({ action: 'qt_tai', tok: 'x' }, true).ok);
// tài khoản giáo viên chỉ thấy lớp mình
ok(m.goi({ action: 'qt_tk_luu', tok, ten_dn: 'gv.an', ho_ten: 'GV An', vai: 'gv', lh: [lh.id], p: MK2 }, true), 'tk_luu');
const gt = ok(m.goi({ action: 'qt_dn', u: 'gv.an', p: MK2 }, true), 'dn gv').tok;
r = ok(m.goi({ action: 'qt_tai', tok: gt }, true), 'tai gv'); assert(r.kids.length === 2);
r = m.goi({ action: 'qt_tk_ds', tok: gt }, true); assert(!r.ok, 'gv không xem tài khoản');
// kiểu dữ liệu trong Sheet
const hs = m.tab('HocSinh'); assert(typeof hs[0].ma_link === 'string' && typeof hs[0].id === 'string');
console.log('OK: tất cả kiểm tra Code.gs qua máy chủ giả');
