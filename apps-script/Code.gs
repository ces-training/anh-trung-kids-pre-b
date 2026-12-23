/**
 * MÁY CHỦ WEB HỌC SINH PRE B (làm ở nhà) · Google Apps Script gắn với Google Sheet RIÊNG của Pre B
 * (bản 1, 23/12/2026; dựng theo máy chủ lớp offline Little Seed bản 10, rút gọn cho một khoá duy nhất).
 *
 * Một Sheet, một link /exec dùng cho:
 *   - web nhà Pre B (nha/): mỗi con một LINK RIÊNG .../nha/?k=MÃ_LINK. Mở link là học, không cần PIN hay đăng nhập.
 *     Lệnh của web con (không cần tài khoản, chỉ cần mã link): con_link, tai, luu, kid, redeem, bang.
 *   - trang quản trị (quan-tri/): đăng nhập bằng tên đăng nhập + mật khẩu. Lệnh bắt đầu bằng qt_.
 *
 * Tab trong Sheet (tự tạo khi chạy hàm caiDat một lần):
 *   CaiDat    : pin_khoa (PIN để tạo tài khoản quản trị ĐẦU TIÊN, cô tự gõ vào ô), khai_giang, ten_lop
 *   HocSinh   : mỗi con một dòng: tên, sao web, ví sao, số ngày đã học, lần học cuối, lớp học, mã link, tiến độ từng tuần
 *   TienDo    : bản lưu ĐẦY ĐỦ tiến độ của con (ngày đã học, ôn lại, sao, phòng quà…) để con đổi máy không mất bài
 *   Thuong    : từng lượt cô thưởng sao
 *   DoiQua    : phiếu đổi quà / học bổng con tạo trên web
 *   BuoiHS, BuoiLop : điểm danh và ghi nhận từng buổi dạy (30 buổi)
 *   GhiChu    : nhật ký từng con (chia sẻ được với con và ba mẹ)
 *   TaiNguyen : link tài liệu của lớp
 *   LopHoc    : các lớp học dùng chung web Pre B
 *   TaiKhoan  : tài khoản nhân sự (mật khẩu chỉ lưu dạng băm có muối)
 *
 * Quy tắc an toàn: link riêng là "chìa khoá" của con. Mọi lệnh của con đều đòi mã link; mã con (id) không đủ để đọc hay ghi.
 * Sheet chứa mã link và PIN khoá nên CHỈ chia sẻ cho người cụ thể, không chia sẻ công khai.
 */

const VERSION = 11;
const TAB = {
  CaiDat:    ['muc', 'gia_tri'],
  HocSinh:   ['id', 'ten', 'tao', 'web', 'vi', 'ngay', 'cuoi', 'luu_cuoi', 'trang_thai', 'lop_hoc', 'ma_link', 'phien', 'tuan'],
  TienDo:    ['id', 'v', 't', 'capnhat', 'do_dai', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'],
  Thuong:    ['id', 'kid', 'n', 'why', 'at', 'huy'],
  DoiQua:    ['code', 'kid', 'ten', 'qua', 'ten_qua', 'sao', 'at', 'st', 'note'],
  BuoiHS:    ['k', 'buoi', 'kid', 'cm', 'tg', 'en', 'zh', 'bt', 'note', 'at'],   // mỗi con mỗi buổi một dòng: có mặt, tham gia, nói EN, nói ZH, bài tập (0–3)
  BuoiLop:   ['k', 'buoi', 'ngay', 'da_day', 'ghi_chu', 'at', 'lh'],             // mỗi buổi (của mỗi lớp học) một dòng
  GhiChu:    ['id', 'kid', 'buoi', 'loai', 'noi_dung', 'at', 'xoa', 'chia_se'],
  TaiNguyen: ['id', 'nhom', 'ten', 'url', 'ghi_chu', 'thu_tu'],
  LopHoc:    ['id', 'ten', 'lich', 'khai_giang', 'ghi_chu', 'tao', 'an'],
  TaiKhoan:  ['id', 'ten_dn', 'ho_ten', 'vai', 'lh', 'muoi', 'bam', 'khoa', 'tao', 'dn_cuoi']
};
/* cột chữ: đặt định dạng văn bản để Sheet không tự đổi mã, ngày, số điện thoại… thành số */
const TEXT_COLS = {
  CaiDat: ['muc', 'gia_tri'], HocSinh: ['id', 'ten', 'cuoi', 'trang_thai', 'lop_hoc', 'ma_link', 'tuan'], TienDo: ['id', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'],
  Thuong: ['id', 'kid', 'why'], DoiQua: ['code', 'kid', 'ten', 'qua', 'ten_qua', 'st', 'note'], BuoiHS: ['k', 'kid', 'cm', 'note'], BuoiLop: ['k', 'ngay', 'ghi_chu', 'lh'],
  GhiChu: ['id', 'kid', 'loai', 'noi_dung'], TaiNguyen: ['id', 'nhom', 'ten', 'url', 'ghi_chu'], LopHoc: ['id', 'ten', 'lich', 'khai_giang', 'ghi_chu'],
  TaiKhoan: ['id', 'ten_dn', 'ho_ten', 'vai', 'lh', 'muoi', 'bam']
};
const KHOA = 'pb';
const TK_NGAY = 30;                                    // đăng nhập nhớ 30 ngày trên máy
const TK_VAI = { qt: 'Quản trị', gv: 'Giáo viên', ql: 'Quản lý học tập' };
const LOAI_GHI = ['tien_bo', 'ho_tro', 'phu_huynh', 'hanh_vi', 'khac'];
const CHUNK = 45000;                                   // một ô Google Sheet chứa tối đa 50.000 ký tự
const MAX_DATA = CHUNK * 6;                            // ~270.000 ký tự tiến độ mỗi con
const BUOI_MAX = 30;                                   // Pre B: 15 tuần × 2 buổi
const TUAN_ID = ['O', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'R1', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12', 'R2'];

/* ===================== cổng vào ===================== */
function doGet(e) { return run_(() => handle_((e && e.parameter) || {})); }
function doPost(e) {
  return run_(() => {
    let q = {};
    try { q = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return { ok: false, err: 'Dữ liệu gửi lên không đọc được' }; }
    return handle_(q);
  });
}
function run_(fn) {
  let out; const lock = LockService.getScriptLock();
  try { lock.waitLock(15000); out = fn(); }
  catch (err) { out = { ok: false, err: String(err && err.message || err) }; }
  finally { try { lock.releaseLock(); } catch (x) {} }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function handle_(q) {
  const act = String(q.action || '');
  if (act === 'ping') return { ok: true, v: VERSION, ten: 'Pre B' };
  return /^qt_/.test(act) ? quanTri_(act, q) : webCon_(act, q);
}

/* ===================== web của con (chỉ cần mã link) ===================== */
function kidLink_(q) {   // tìm con theo mã link riêng; không có hoặc sai thì không đọc, không ghi gì
  const m = String(q.k || '').trim(); if (m.length < 8) return null;
  return find_('HocSinh', 'ma_link', m);
}
function lechPhien_(q, k) {   // máy còn giữ dữ liệu trước lần làm lại (hàm lamLaiTuDau) thì không ghi
  const ph = +k.phien || 0;
  if (q.ph != null && q.ph !== '' && +q.ph !== ph) return { ok: false, phien: true, ph, err: 'Dữ liệu học đã được làm mới' };
  if ((q.ph == null || q.ph === '') && ph > 0 && q.action === 'luu') return { ok: false, phien: true, ph, err: 'Dữ liệu học đã được làm mới' };
  return null;
}
function webCon_(act, q) {
  if (act === 'zoomsao' || act === 'orders') act = 'kid';   // tên cũ trong mã phòng quà mẫu
  const k = kidLink_(q);
  if (!k) { if (['con_link', 'tai', 'luu', 'kid', 'redeem', 'bang'].includes(act)) return { ok: false, err: 'Link này không còn dùng được. Ba mẹ xin cô link mới nhé.', link: true }; return { ok: false, err: 'Lệnh không rõ' }; }
  const o = k.obj, id = String(o.id);
  switch (act) {
    case 'con_link': return { ok: true, id, ten: o.ten, ph: +o.phien || 0 };
    case 'tai': {   // lấy bản tiến độ đầy đủ; ghi luôn "hôm nay con có mở web"
      const lc = lechPhien_({ ph: q.ph, action: 'tai' }, o); if (lc) return lc;
      const t = find_('TienDo', 'id', id), hn = ngay_(q.today);
      if (hn && hn !== String(o.cuoi || '')) set_('HocSinh', k.row, { cuoi: hn });
      return { ok: true, id, ten: o.ten, v: t ? +t.obj.v || 0 : 0, t: t ? +t.obj.t || 0 : 0, data: t ? readData_(t.obj) : '', ph: +o.phien || 0 };
    }
    case 'luu': {   // lưu bản tiến độ; base phải trùng phiên bản đang có, nếu không trả bản mới hơn để web gộp rồi gửi lại
      const lc = lechPhien_(q, o); if (lc) return lc;
      const data = typeof q.data === 'string' ? q.data : JSON.stringify(q.data || {});
      if (data.length > MAX_DATA) return { ok: false, err: 'Tiến độ quá lớn để lưu' };
      const t = find_('TienDo', 'id', id), cur = t ? +t.obj.v || 0 : 0;
      if ((+q.base || 0) !== cur) return { ok: false, xung: true, v: cur, t: t ? +t.obj.t || 0 : 0, data: t ? readData_(t.obj) : '' };
      const w = { id, v: cur + 1, t: +q.t || Date.now(), capnhat: new Date(), do_dai: data.length };
      for (let i = 0; i < 6; i++) w['d' + (i + 1)] = data.slice(i * CHUNK, (i + 1) * CHUNK);
      if (t) set_('TienDo', t.row, w); else add_('TienDo', w);
      const h = { luu_cuoi: new Date(), web: Math.max(0, Math.round(+q.web || 0)), vi: Math.max(0, Math.round(+q.vi || 0)), ngay: Math.max(0, Math.min(60, Math.round(+q.ngay || 0))) };
      const cu = ngay_(q.today); if (cu) h.cuoi = cu;
      const tu = tuanSach_(q.tuan); if (tu) h.tuan = tu;
      set_('HocSinh', k.row, h);
      return { ok: true, v: cur + 1 };
    }
    case 'kid': {   // sao cô thưởng + tình trạng phiếu đổi quà (hai việc web hỏi chung một lần)
      return { ok: true, id, ten: o.ten, sao: rows_('Thuong').filter(a => a.kid === id && !truthy_(a.huy)).reduce((s, a) => s + (+a.n || 0), 0),
        orders: rows_('DoiQua').filter(r => r.kid === id).map(r => ({ code: r.code, status: r.st, note: r.note || '' })) };
    }
    case 'redeem': {   // phiếu đổi quà / học bổng con tạo; mã phiếu không trùng
      const code = String(q.code || '').trim().slice(0, 20); if (!code) return { ok: false, err: 'Thiếu mã phiếu' };
      if (!find_('DoiQua', 'code', code)) add_('DoiQua', { code, kid: id, ten: o.ten, qua: String(q.item || '').slice(0, 40), ten_qua: String(q.itemName || q.item || '').slice(0, 120), sao: Math.max(0, Math.round(+q.cost || 0)), at: new Date(), st: 'cho', note: '' });
      return { ok: true };
    }
    case 'bang': {   // báo cáo chung cho con và ba mẹ: chỉ số liệu của chính con + nhận xét cô chọn chia sẻ
      const lh = String(o.lop_hoc || ''), lhO = lh ? lopHoc_().find(x => x.id === lh) : null, cfg = caiDatMap_();
      const bl = rows_('BuoiLop').filter(r => String(r.lh || '') === (lhO ? lh : '')), ngayBuoi = {}; bl.forEach(r => { ngayBuoi[+r.buoi] = ngay_(r.ngay); });
      return { ok: true, ten: o.ten, web: +o.web || 0, ngay: +o.ngay || 0, cuoi: String(o.cuoi || ''), tuan: parseO_(o.tuan), khai_giang: ngay_((lhO && lhO.khai_giang) || cfg.khai_giang), lop_hoc: lhO ? lhO.ten : '',
        sao_co: rows_('Thuong').filter(a => a.kid === id && !truthy_(a.huy)).reduce((s, a) => s + (+a.n || 0), 0),
        da_day: bl.filter(r => truthy_(r.da_day)).map(r => +r.buoi).sort((a, b) => a - b),
        buoi: rows_('BuoiHS').filter(r => r.kid === id).map(r => ({ buoi: +r.buoi, cm: r.cm || '', bt: r.bt === '' ? '' : +r.bt, ngay: ngayBuoi[+r.buoi] || '' })).sort((a, b) => a.buoi - b.buoi),   // chỉ có mặt và bài tập; mức tham gia/nói là việc riêng của cô
        gc: rows_('GhiChu').filter(r => r.kid === id && !truthy_(r.xoa) && truthy_(r.chia_se)).reverse().slice(0, 30).map(gcOut_) };
    }
  }
  return { ok: false, err: 'Lệnh không rõ' };
}

/* ===================== trang quản trị (đăng nhập bằng tài khoản) ===================== */
function quanTri_(act, q) {
  if (act === 'qt_dn') {   // đăng nhập: u (tên đăng nhập), p (mật khẩu)
    const u = String(q.u || '').trim().toLowerCase(), cache = CacheService.getScriptCache(), key = 'dn_' + u, sai = +cache.get(key) || 0;
    if (sai >= 6) return { ok: false, err: 'Nhập sai nhiều lần. Chờ 10 phút rồi thử lại nhé.' };
    const r = rows_('TaiKhoan').find(x => x.ten_dn === u && !truthy_(x.khoa));
    if (!r || bam_(String(q.p || ''), r.muoi) !== r.bam) { cache.put(key, String(sai + 1), 600); return { ok: false, err: 'Sai tên đăng nhập hoặc mật khẩu' }; }
    cache.remove(key); const f = find_('TaiKhoan', 'id', r.id); set_('TaiKhoan', f.row, { dn_cuoi: new Date() });
    return { ok: true, tok: tokTao_(r), toi: tkOut_(r) };
  }
  if (act === 'qt_tk_dau') {   // tạo tài khoản quản trị ĐẦU TIÊN bằng PIN khoá trong tab CaiDat (chỉ khi chưa có quản trị nào)
    if (rows_('TaiKhoan').some(x => x.vai === 'qt' && !truthy_(x.khoa))) return { ok: false, err: 'Đã có tài khoản quản trị. Đăng nhập bằng tài khoản đó nhé.' };
    const pin = String(caiDatMap_().pin_khoa || '').trim();
    if (!pin) return { ok: false, err: 'Chưa đặt PIN khoá. Mở tab CaiDat của Sheet, gõ một dãy số vào ô bên phải hàng pin_khoa rồi thử lại.' };
    if (String(q.pin || '').trim() !== pin) return { ok: false, err: 'Sai PIN khoá' };
    const e = tkKiem_(q, true); if (e) return e;
    const o = tkMoi_(q, 'qt', []); add_('TaiKhoan', o); return { ok: true, tok: tokTao_(o), toi: tkOut_(o) };
  }
  const tk = tkTuTok_(q.tok); if (!tk) return { ok: false, het: true, err: 'Phiên đăng nhập đã hết. Đăng nhập lại nhé.' };
  const ad = tk.vai === 'qt';
  const lhOk = lh => ad || (!!lh && tk.lh.includes(String(lh)));
  const kidOk = o => ad || lhOk(String(o.lop_hoc || ''));
  const chi = (...v) => v.includes(tk.vai) ? null : { ok: false, err: 'Tài khoản ' + TK_VAI[tk.vai] + ' không làm được việc này' };
  const mineKids = () => rows_('HocSinh').filter(kidOk);
  const kidCua = id => { const k = find_('HocSinh', 'id', id); return k && kidOk(k.obj) ? k : null; };

  switch (act) {
    case 'qt_tai': {   // một lần tải đủ dữ liệu cho cả trang quản trị
      if (!ad && !lopHoc_().some(l => tk.lh.includes(l.id))) return { ok: false, khong_lop: true, err: 'Tài khoản này chưa được giao lớp nào' };
      const cfg = caiDatMap_(), kids = mineKids(), ids = new Set(kids.map(k => String(k.id))), lhV = r => lhOk(String(r.lh || ''));
      return { ok: true, v: VERSION, toi: tkOut_(tk), lh_all: lhAll_().filter(l => lhOk(l.id)), cfg: { ten_lop: cfg.ten_lop || 'Pre B', khai_giang: ngay_(cfg.khai_giang) },
        lh: lopHoc_().filter(l => lhOk(l.id)).map(lhOut_), td: [], hl: [],
        kids: kids.map(k => Object.assign(kidOut_(k), { lh: String(k.lop_hoc || ''), link: String(k.ma_link || ''), tuan: parseO_(k.tuan) })),
        awards: rows_('Thuong').filter(a => ids.has(a.kid)).reverse().slice(0, 400).map(awardOut_),
        orders: rows_('DoiQua').filter(o => ids.has(o.kid)).reverse().map(orderOut_),
        hs: rows_('BuoiHS').filter(r => ids.has(r.kid)).map(hsOut_), bl: rows_('BuoiLop').filter(lhV).map(blOut_),
        gc: rows_('GhiChu').filter(r => !truthy_(r.xoa) && ids.has(r.kid)).reverse().slice(0, 1500).map(gcOut_),
        tn: rows_('TaiNguyen').sort((a, b) => (+a.thu_tu || 0) - (+b.thu_tu || 0)).map(tnOut_) };
    }
    /* ---- tài khoản nhân sự ---- */
    case 'qt_tk_ds': { const bad = chi('qt'); if (bad) return bad; return { ok: true, tk: rows_('TaiKhoan').map(tkOut_), lh_all: lhAll_() }; }
    case 'qt_tk_luu': {   // tạo / sửa tài khoản: ten_dn, ho_ten, vai, lh (mảng mã lớp), p (mật khẩu, bắt buộc khi tạo)
      const bad = chi('qt'); if (bad) return bad;
      const vai = TK_VAI[q.vai] ? q.vai : 'gv', lhs = lhList_(q.lh).filter(id => lopHoc_().some(l => l.id === id));
      if (q.id) {
        const f = find_('TaiKhoan', 'id', q.id); if (!f) return { ok: false, err: 'Không có tài khoản này' };
        if (String(q.id) === tk.id && vai !== 'qt') return { ok: false, err: 'Không tự bỏ quyền quản trị của mình được' };
        const o = { ho_ten: String(q.ho_ten || f.obj.ho_ten).trim().slice(0, 60), vai, lh: lhs.join(',') };
        if (q.p) { if (String(q.p).length < 6) return { ok: false, err: 'Mật khẩu cần ít nhất 6 ký tự' }; o.muoi = muoi_(); o.bam = bam_(String(q.p), o.muoi); }
        set_('TaiKhoan', f.row, o); return { ok: true };
      }
      const e = tkKiem_(q, true); if (e) return e;
      const o = tkMoi_(q, vai, lhs); add_('TaiKhoan', o); return { ok: true, id: o.id };
    }
    case 'qt_tk_khoa': {
      const bad = chi('qt'); if (bad) return bad;
      if (String(q.id) === tk.id) return { ok: false, err: 'Không tự khoá tài khoản của mình được' };
      const f = find_('TaiKhoan', 'id', q.id); if (!f) return { ok: false, err: 'Không có tài khoản này' };
      set_('TaiKhoan', f.row, { khoa: +q.khoa ? 'x' : '' }); return { ok: true };
    }
    case 'qt_mk': {   // tự đổi mật khẩu: cu, moi
      const f = find_('TaiKhoan', 'id', tk.id); if (bam_(String(q.cu || ''), f.obj.muoi) !== f.obj.bam) return { ok: false, err: 'Mật khẩu cũ chưa đúng' };
      if (String(q.moi || '').length < 6) return { ok: false, err: 'Mật khẩu mới cần ít nhất 6 ký tự' };
      const o = { muoi: muoi_() }; o.bam = bam_(String(q.moi), o.muoi); set_('TaiKhoan', f.row, o);
      return { ok: true, tok: tokTao_(Object.assign({}, f.obj, o)) };
    }
    /* ---- các con: tạo tài khoản (link riêng), đổi link, tên, nghỉ học, xếp lớp ---- */
    case 'qt_kids_them': {   // dán danh sách tên → tạo hàng loạt, mỗi con một mã và một link riêng
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const lh = String(q.lh || ''); if (lh && !lopHoc_().some(x => x.id === lh)) return { ok: false, err: 'Không có lớp học này' };
      if (!lhOk(lh)) return { ok: false, err: 'Chọn lớp của mình để thêm các con vào' };
      let names = q.ten; if (typeof names === 'string') { try { names = JSON.parse(names); } catch (x) { names = names.split('\n'); } }
      names = (names || []).map(x => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 60);
      return { ok: true, kids: names.map(ten => kidMoi_(ten, lh)) };
    }
    case 'qt_addkid': {   // thêm một bạn (từ tab Sao & quà)
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const lh = String(q.lh || ''); if (!lhOk(lh)) return { ok: false, err: 'Chọn lớp của mình để thêm bạn vào' };
      return Object.assign({ ok: true }, kidMoi_(String(q.ten || '').trim().slice(0, 40) || 'Bạn mới', lh));
    }
    case 'qt_link': {   // tạo / đổi link riêng (link cũ hết dùng)
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const ids = (Array.isArray(q.ids) ? q.ids : String(q.ids || '').split(',')).map(String).filter(Boolean), out = [];
      ids.forEach(id => { const k = kidCua(id); if (!k) return; const m = maLinkMoi_(); set_('HocSinh', k.row, { ma_link: m }); out.push({ id, link: m }); });
      return { ok: true, kids: out };
    }
    case 'qt_hs': {   // sửa tên, đánh dấu nghỉ học / đang học
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const k = kidCua(q.id); if (!k) return { ok: false, err: 'Không có con này trong lớp' };
      const o = {}; if (q.ten != null && String(q.ten).trim()) o.ten = String(q.ten).trim().slice(0, 40);
      if (q.tt != null) o.trang_thai = q.tt === 'nghi' ? 'nghi' : '';
      set_('HocSinh', k.row, o); return { ok: true };
    }
    case 'qt_chuyen': {   // xếp / chuyển các con sang lớp học khác (lh rỗng = chưa xếp lớp)
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const lh = String(q.lh || ''); if (lh && !lopHoc_().some(x => x.id === lh)) return { ok: false, err: 'Không có lớp học này' };
      if (!lhOk(lh) && lh) return { ok: false, err: 'Không chuyển sang lớp không được giao' };
      let n = 0; (Array.isArray(q.ids) ? q.ids : String(q.ids || '').split(',')).map(String).forEach(id => { const k = kidCua(id); if (!k) return; set_('HocSinh', k.row, { lop_hoc: lh }); n++; });
      return { ok: true, n };
    }
    /* ---- điểm danh, ghi chú ---- */
    case 'qt_buoi': {   // lưu một buổi: thông tin buổi + điểm danh/ghi nhận từng con
      const b = Math.round(+q.buoi); if (!(b >= 0 && b <= BUOI_MAX)) return { ok: false, err: 'Số buổi không hợp lệ' };
      const mine = new Set(mineKids().map(k => String(k.id))), now = new Date(), lh = String(q.lh || '');
      if (lh && !lopHoc_().some(x => x.id === lh)) return { ok: false, err: 'Không có lớp học này' };
      if (!lhOk(lh)) return { ok: false, err: 'Chọn lớp của mình ở ô Lớp trên đầu trang trước khi lưu buổi' };
      upsertMany_('BuoiLop', [{ k: b + (lh ? '|' + lh : ''), buoi: b, ngay: ngay_(q.ngay), da_day: truthy_(q.da_day) ? 1 : '', ghi_chu: String(q.ghi_chu || '').slice(0, 600), at: now, lh }]);
      let rows = q.rows; if (typeof rows === 'string') { try { rows = JSON.parse(rows); } catch (x) { rows = []; } }
      const lv = x => (x === '' || x == null) ? '' : Math.max(0, Math.min(3, Math.round(+x) || 0));
      const list = (rows || []).filter(r => mine.has(String(r.kid))).map(r => ({ k: b + '|' + r.kid, buoi: b, kid: String(r.kid),
        cm: ['c', 'v', 'p', 't'].includes(r.cm) ? r.cm : '', tg: lv(r.tg), en: lv(r.en), zh: lv(r.zh), bt: lv(r.bt), note: String(r.note || '').slice(0, 300), at: now }));
      upsertMany_('BuoiHS', list);
      return { ok: true, n: list.length };
    }
    case 'qt_gc_them': {
      const k = kidCua(q.kid); if (!k) return { ok: false, err: 'Không có con này trong lớp' };
      const nd = String(q.noi_dung || '').trim().slice(0, 800); if (!nd) return { ok: false, err: 'Chưa có nội dung' };
      const o = { id: newId_('N'), kid: String(q.kid), buoi: q.buoi === '' || q.buoi == null ? '' : Math.round(+q.buoi), loai: LOAI_GHI.includes(q.loai) ? q.loai : 'khac', noi_dung: nd, at: new Date(), xoa: '', chia_se: (q.chia_se === '1' || q.chia_se === 1 || q.chia_se === true) ? 'x' : '' };
      add_('GhiChu', o); return { ok: true, note: gcOut_(o) };
    }
    case 'qt_gc_xoa': { const g = find_('GhiChu', 'id', q.id); if (g && kidCua(g.obj.kid)) set_('GhiChu', g.row, { xoa: 'x' }); return { ok: true }; }
    case 'qt_gc_chia': {   // bật/tắt chia sẻ một ghi chú với con và ba mẹ
      const g = find_('GhiChu', 'id', q.id); if (!g || !kidCua(g.obj.kid)) return { ok: false, err: 'Không có ghi chú này' };
      set_('GhiChu', g.row, { chia_se: (q.v === '1' || q.v === 1 || q.v === true) ? 'x' : '' }); return { ok: true };
    }
    /* ---- sao và quà ---- */
    case 'qt_award': {
      const mine = new Set(mineKids().map(k => String(k.id))), n = Math.max(1, Math.min(10, Math.round(+q.n) || 1)); let c = 0;
      String(q.ids || '').split(',').filter(Boolean).forEach(id => { if (!mine.has(id)) return; add_('Thuong', { id: newId_('A'), kid: id, n, why: String(q.why || '').slice(0, 120), at: new Date(), huy: '' }); c++; });
      return { ok: true, n: c };
    }
    case 'qt_unaward': { const a = find_('Thuong', 'id', q.aid); if (a && kidCua(a.obj.kid)) set_('Thuong', a.row, { huy: 'x' }); return { ok: true }; }
    case 'qt_order': {
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const o = find_('DoiQua', 'code', q.code); if (o && kidCua(o.obj.kid)) set_('DoiQua', o.row, { st: ['cho', 'duyet', 'da_trao', 'tu_choi'].includes(q.st) ? q.st : 'cho', note: String(q.note || '').slice(0, 200) });
      return { ok: true };
    }
    /* ---- tài nguyên, lớp học, ngày khai giảng ---- */
    case 'qt_tn_luu': {
      const bad = chi('qt', 'ql'); if (bad) return bad;
      const url = String(q.url || '').trim(); if (!/^https?:\/\//i.test(url)) return { ok: false, err: 'Link phải bắt đầu bằng https://' };
      const o = { nhom: String(q.nhom || 'Khác').slice(0, 40), ten: String(q.ten || url).slice(0, 100), url: url.slice(0, 600), ghi_chu: String(q.ghi_chu || '').slice(0, 200), thu_tu: +q.thu_tu || 0 };
      const cur = q.id ? find_('TaiNguyen', 'id', q.id) : null;
      if (cur) { set_('TaiNguyen', cur.row, o); return { ok: true, id: String(q.id) }; }
      o.id = newId_('T'); add_('TaiNguyen', o); return { ok: true, id: o.id };
    }
    case 'qt_tn_xoa': { const bad = chi('qt', 'ql'); if (bad) return bad; const t = find_('TaiNguyen', 'id', q.id); if (t) sh_('TaiNguyen').deleteRow(t.row); return { ok: true }; }
    case 'qt_lop': {   // ngày khai giảng chung của khoá (khi chưa xếp lớp học)
      const bad = chi('qt'); if (bad) return bad;
      datCaiDat_('khai_giang', ngay_(q.khai_giang)); return { ok: true };
    }
    case 'qt_lh_luu': {   // tạo lớp mới hoặc sửa tên, lịch, ngày khai giảng, ghi chú
      const bad = chi('qt'); if (bad) return bad;
      const ten = String(q.ten || '').trim().slice(0, 60); if (!ten) return { ok: false, err: 'Chưa có tên lớp' };
      if (lopHoc_().some(x => x.id !== String(q.id || '') && tenSo_(x.ten) === tenSo_(ten))) return { ok: false, err: 'Đã có lớp tên như vậy' };
      const o = { ten, lich: String(q.lich || '').trim().slice(0, 120), khai_giang: ngay_(q.khai_giang), ghi_chu: String(q.ghi_chu || '').trim().slice(0, 300) };
      if (q.id) { const c = find_('LopHoc', 'id', q.id); if (!c || truthy_(c.obj.an)) return { ok: false, err: 'Không có lớp này' }; set_('LopHoc', c.row, o); return { ok: true, id: String(q.id) }; }
      o.id = newId_('L'); o.tao = new Date(); o.an = ''; add_('LopHoc', o); return { ok: true, id: o.id };
    }
    case 'qt_lh_xoa': {   // chỉ xoá được lớp không còn bạn nào
      const bad = chi('qt'); if (bad) return bad;
      const c = find_('LopHoc', 'id', q.id); if (!c) return { ok: false, err: 'Không có lớp này' };
      const n = rows_('HocSinh').filter(k => String(k.lop_hoc || '') === String(q.id)).length;
      if (n) return { ok: false, err: 'Lớp còn ' + n + ' bạn. Chuyển các bạn sang lớp khác trước khi xoá.' };
      set_('LopHoc', c.row, { an: 'x' }); return { ok: true };
    }
  }
  return { ok: false, err: 'Lệnh không rõ' };
}

/* ===================== hàm cô chạy một lần trong trình soạn Apps Script ===================== */
/* Tạo các tab, các hàng cài đặt và vài link tài nguyên. Chạy lại không làm mất dữ liệu. */
function caiDat() {
  Object.keys(TAB).forEach(name => sh_(name));
  const m = caiDatMap_();
  if (m.pin_khoa === undefined) datCaiDat_('pin_khoa', '');
  if (m.khai_giang === undefined) datCaiDat_('khai_giang', '');
  if (m.ten_lop === undefined) datCaiDat_('ten_lop', 'Pre B');
  const url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  if (!rows_('TaiNguyen').some(r => r.url === url)) add_('TaiNguyen', { id: newId_('T'), nhom: 'Quản lý lớp', ten: 'Google Sheet quản lý học sinh Pre B', url, ghi_chu: 'Chứa mã link của các con: chỉ chia sẻ cho người cụ thể', thu_tu: 1 });
  Logger.log('Xong. Việc tiếp theo: (1) tab CaiDat, gõ một dãy số bất kỳ vào ô bên phải hàng pin_khoa (chỉ dùng một lần để tạo tài khoản quản trị đầu tiên); (2) Triển khai → Triển khai mới → Ứng dụng web.');
}
/* XOÁ toàn bộ tiến độ học của mọi con (giữ tên, link, lớp, điểm danh) và buộc các máy bỏ dữ liệu cũ. Chỉ chạy khi cô muốn làm lại từ đầu, ví dụ sau khi thử nghiệm. */
function lamLaiTuDau() {
  const P = PropertiesService.getScriptProperties(), ph = (+P.getProperty('PHIEN') || 0) + 1; P.setProperty('PHIEN', String(ph));
  const s = sh_('TienDo'); if (s.getLastRow() > 1) s.deleteRows(2, s.getLastRow() - 1);
  rows_('HocSinh').forEach(k => { const f = find_('HocSinh', 'id', k.id); set_('HocSinh', f.row, { web: 0, vi: 0, ngay: 0, cuoi: '', luu_cuoi: '', tuan: '', phien: ph }); });
  Logger.log('Đã làm lại từ đầu, phiên ' + ph + '. Thưởng sao và phiếu quà không bị xoá.');
}

/* ===================== tiện ích ===================== */
function kidMoi_(ten, lh) {
  const have = new Set(rows_('HocSinh').map(x => String(x.id))); let id; do { id = newId_(''); } while (have.has(id));
  const ml = maLinkMoi_(); add_('HocSinh', { id, ten, tao: new Date(), web: 0, vi: 0, ngay: 0, cuoi: '', luu_cuoi: '', trang_thai: '', lop_hoc: lh || '', ma_link: ml, phien: +phienHT_() || 0, tuan: '' });
  return { id, ten, link: ml };
}
function caiDatMap_() { const o = {}; rows_('CaiDat').forEach(r => { o[r.muc] = r.gia_tri; }); return o; }
function datCaiDat_(muc, gt) { const f = find_('CaiDat', 'muc', muc); if (f) set_('CaiDat', f.row, { gia_tri: String(gt) }); else add_('CaiDat', { muc, gia_tri: String(gt) }); }
function parseO_(s) { try { const o = JSON.parse(String(s || '{}')); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
function tuanSach_(t) {   // tiến độ từng tuần {"O":4,"U1":2}: chỉ nhận mã tuần Pre B và số 0–4
  if (!t || typeof t !== 'object') return '';
  const o = {}; TUAN_ID.forEach(id => { const n = Math.round(+t[id]); if (n > 0) o[id] = Math.min(4, n); }); return JSON.stringify(o);
}
function ngay_(v) {   // → "yyyy-mm-dd". Nhận ô ngày, "2026-12-23" hoặc "23/12/2026"
  if (v === '' || v == null) return '';
  if (typeof v === 'number') return Utilities.formatDate(new Date(v), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  const s = String(v).trim(), p2 = n => ('0' + n).slice(-2); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + p2(m[2]) + '-' + p2(m[3]);
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + '-' + p2(m[2]) + '-' + p2(m[1]);
  return '';
}
/* ghi nhiều dòng một lượt theo cột khoá k (có thì sửa, chưa có thì thêm) */
function upsertMany_(name, list) {
  if (!list.length) return;
  const s = sh_(name), h = head_(s), tx = TEXT_COLS[name] || [], kc = h.indexOf('k'), n = Math.max(0, s.getLastRow() - 1);
  const v = n ? s.getRange(2, 1, n, h.length).getValues() : [], idx = {}; v.forEach((r, i) => { idx[String(r[kc])] = i; });
  const cell = (c, x) => x === undefined ? '' : (tx.includes(c) ? String(x) : x), add = [];
  list.forEach(o => { const i = idx[o.k];
    if (i === undefined) add.push(o); else h.forEach((c, j) => { if (o[c] !== undefined) v[i][j] = cell(c, o[c]); }); });
  if (v.length) s.getRange(2, 1, v.length, h.length).setValues(v);
  if (add.length) { const st = s.getLastRow() + 1;
    h.forEach((c, j) => { if (tx.includes(c)) s.getRange(st, j + 1, add.length, 1).setNumberFormat('@'); });
    s.getRange(st, 1, add.length, h.length).setValues(add.map(o => h.map(c => cell(c, o[c])))); }
}
function kidOut_(k) { return { id: String(k.id), lop: KHOA, ten: String(k.ten), tao: +k.tao || 0, web: +k.web || 0, vi: +k.vi || 0, ngay: +k.ngay || 0, cuoi: String(k.cuoi || ''), luu: +k.luu_cuoi || 0, tt: k.trang_thai || '', nguon: '' }; }
function awardOut_(a) { return { id: String(a.id), kid: a.kid, n: +a.n || 0, why: a.why || '', at: +a.at || 0, huy: truthy_(a.huy) }; }
function orderOut_(o) { return { code: o.code, kid: o.kid, ten: o.ten, qua: o.qua, ten_qua: o.ten_qua, sao: +o.sao || 0, at: +o.at || 0, st: o.st, note: o.note || '' }; }
function hsOut_(r) { return { buoi: +r.buoi, kid: r.kid, cm: r.cm || '', tg: r.tg === '' ? '' : +r.tg, en: r.en === '' ? '' : +r.en, zh: r.zh === '' ? '' : +r.zh, bt: r.bt === '' ? '' : +r.bt, note: r.note || '' }; }
function blOut_(r) { return { buoi: +r.buoi, ngay: ngay_(r.ngay), da_day: truthy_(r.da_day), ghi_chu: r.ghi_chu || '', lh: String(r.lh || '') }; }
function gcOut_(r) { return { id: String(r.id), kid: r.kid, buoi: r.buoi === '' ? '' : +r.buoi, loai: r.loai || 'khac', nd: r.noi_dung || '', at: +r.at || 0, cs: truthy_(r.chia_se) }; }
function lhOut_(r) { return { id: String(r.id), ten: r.ten || '', lich: r.lich || '', khai_giang: ngay_(r.khai_giang), ghi_chu: r.ghi_chu || '' }; }
function tnOut_(r) { return { id: String(r.id), nhom: r.nhom || 'Khác', ten: r.ten || '', url: r.url || '', ghi_chu: r.ghi_chu || '', thu_tu: +r.thu_tu || 0 }; }
function lopHoc_() { return rows_('LopHoc').filter(x => !truthy_(x.an)).sort((a, b) => String(a.ten).localeCompare(String(b.ten), 'vi')); }
function lhAll_() { return lopHoc_().map(x => ({ id: String(x.id), khoa: KHOA, ten: x.ten || '' })); }
function lhList_(x) { return (Array.isArray(x) ? x : String(x || '').split(',')).map(s => String(s).trim()).filter(Boolean); }
function maLinkMoi_() { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let s; do { s = ''; for (let i = 0; i < 10; i++) s += A[Math.floor(Math.random() * A.length)]; } while (rows_('HocSinh').some(x => x.ma_link === s)); return s; }
function phienHT_() { return PropertiesService.getScriptProperties().getProperty('PHIEN') || 0; }
function tenSo_(t) { return String(t || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); }
function newId_(p) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = p || ''; for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function truthy_(x) { return x !== '' && x !== false && x !== 0 && x != null; }
function readData_(o) { let s = ''; for (let i = 1; i <= 6; i++) s += String(o['d' + i] || ''); return s; }

/* ---------- tài khoản: băm mật khẩu có muối, phiên đăng nhập ký bằng khoá riêng của máy chủ ---------- */
function hex_(b) { return b.map(x => ('0' + ((x + 256) % 256).toString(16)).slice(-2)).join(''); }
function muoi_() { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Math.random() + '|' + Date.now() + '|' + Math.random(), Utilities.Charset.UTF_8)).slice(0, 24); }
function bam_(p, m) { let h = String(m) + '|' + p; for (let i = 0; i < 300; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + '|' + m, Utilities.Charset.UTF_8)); return h; }
function khoaBi_() { const P = PropertiesService.getScriptProperties(); let k = P.getProperty('TK_KHOA'); if (!k) { k = muoi_() + muoi_(); P.setProperty('TK_KHOA', k); } return k; }
function ky_(s) { return hex_(Utilities.computeHmacSha256Signature(s, khoaBi_(), Utilities.Charset.UTF_8)).slice(0, 40); }
function tokTao_(r) { const het = Date.now() + TK_NGAY * 864e5, base = String(r.id) + '.' + het; return base + '.' + ky_(base + '.' + String(r.bam).slice(0, 16)); }
function tkTuTok_(t) {
  const p = String(t || '').split('.'); if (p.length !== 3 || !(+p[1] > Date.now())) return null;
  const r = rows_('TaiKhoan').find(x => x.id === p[0] && !truthy_(x.khoa)); if (!r) return null;
  if (ky_(p[0] + '.' + p[1] + '.' + String(r.bam).slice(0, 16)) !== p[2]) return null;
  return { id: String(r.id), ten_dn: r.ten_dn, ho_ten: String(r.ho_ten || ''), vai: TK_VAI[r.vai] ? r.vai : 'gv', lh: lhList_(r.lh) };
}
function tkOut_(r) { return r ? { id: String(r.id), ten_dn: String(r.ten_dn || ''), ho_ten: String(r.ho_ten || ''), vai: r.vai, lh: lhList_(r.lh), khoa: truthy_(r.khoa), dn_cuoi: +r.dn_cuoi || 0 } : null; }
function tkKiem_(q) {
  const u = String(q.ten_dn || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(u)) return { ok: false, err: 'Tên đăng nhập 3–30 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch' };
  if (rows_('TaiKhoan').some(x => x.ten_dn === u)) return { ok: false, err: 'Tên đăng nhập này đã có người dùng' };
  if (String(q.p || '').length < 6) return { ok: false, err: 'Mật khẩu cần ít nhất 6 ký tự' };
  if (!String(q.ho_ten || '').trim()) return { ok: false, err: 'Nhập họ tên người dùng' };
  return null;
}
function tkMoi_(q, vai, lhs) { const m = muoi_(); return { id: newId_('U'), ten_dn: String(q.ten_dn).trim().toLowerCase(), ho_ten: String(q.ho_ten).trim().slice(0, 60), vai, lh: lhs.join(','), muoi: m, bam: bam_(String(q.p), m), khoa: '', tao: new Date(), dn_cuoi: '' }; }

/* ---------- Google Sheet ---------- */
const SH_ = {};   // nhớ tab đã kiểm trong một lượt gọi
function sh_(name) {
  if (SH_[name]) return SH_[name];
  const ss = SpreadsheetApp.getActiveSpreadsheet(); let s = ss.getSheetByName(name);
  if (!s) s = ss.insertSheet(name);
  const head = TAB[name], cur = s.getLastColumn() ? s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(String) : [];
  const miss = head.filter(h => !cur.includes(h));
  if (!cur.filter(Boolean).length) { s.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#FFF4CC'); s.setFrozenRows(1); }
  else if (miss.length) s.getRange(1, cur.length + 1, 1, miss.length).setValues([miss]).setFontWeight('bold').setBackground('#FFF4CC');
  if (!cur.filter(Boolean).length || miss.length) {
    const hh = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(String);
    (TEXT_COLS[name] || []).forEach(c => { const j = hh.indexOf(c); if (j >= 0) s.getRange(2, j + 1, Math.max(1, s.getMaxRows() - 1), 1).setNumberFormat('@'); });
  }
  return (SH_[name] = s);
}
function head_(s) { return s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(String); }
function norm_(name, k, x) {
  if (x instanceof Date) return x.getTime();
  return (TEXT_COLS[name] || []).includes(k) ? String(x) : x;
}
function rows_(name) {
  const s = sh_(name), v = s.getDataRange().getValues(), h = v[0].map(String);
  return v.slice(1).filter(r => r.some(x => x !== '')).map(r => { const o = {}; h.forEach((k, j) => o[k] = norm_(name, k, r[j])); return o; });
}
function find_(name, key, val) {
  const s = sh_(name), v = s.getDataRange().getValues(), h = v[0].map(String), c = h.indexOf(key);
  for (let i = 1; i < v.length; i++) if (String(v[i][c]) === String(val)) { const o = {}; h.forEach((k, j) => o[k] = norm_(name, k, v[i][j])); return { row: i + 1, obj: o }; }
  return null;
}
function add_(name, o) {
  const s = sh_(name), h = head_(s), row = s.getLastRow() + 1, tx = TEXT_COLS[name] || [];
  h.forEach((k, j) => { if (tx.includes(k)) s.getRange(row, j + 1).setNumberFormat('@'); });
  s.getRange(row, 1, 1, h.length).setValues([h.map(k => o[k] === undefined ? '' : (tx.includes(k) ? String(o[k]) : o[k]))]);
}
function set_(name, row, o) {
  const s = sh_(name), h = head_(s), tx = TEXT_COLS[name] || [];
  Object.keys(o).forEach(k => { const c = h.indexOf(k); if (c < 0) return; const r = s.getRange(row, c + 1);
    if (tx.includes(k)) r.setNumberFormat('@').setValue(String(o[k])); else r.setValue(o[k]); });
}
