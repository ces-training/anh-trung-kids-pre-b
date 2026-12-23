/* Máy chủ giả để chạy apps-script/Code.gs ngay trên máy tính, không cần Google.
   Giả lập đủ SpreadsheetApp, LockService, CacheService, PropertiesService, Utilities, ContentService mà Code.gs dùng,
   kể cả cách Google Sheet tự đổi chuỗi giống số thành số và chuỗi giống ngày thành ngày (trừ ô định dạng văn bản "@"),
   để bắt các lỗi kiểu dữ liệu trước khi chị dán lên Google.
   Dùng:  const { MayChu } = require('./mock'); const m = new MayChu(); await m.goi({action:'ping'})  */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

class Range {
  constructor(sh, r, c, nr, nc) { this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
  cells(fn) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) fn(this.r + i, this.c + j, i, j); }
  getValues() { const out = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sh.get(this.r + i, this.c + j)); out.push(row); } return out; }
  setValues(v) { this.cells((r, c, i, j) => this.sh.put(r, c, v[i][j])); return this; }
  setValue(x) { this.cells((r, c) => this.sh.put(r, c, x)); return this; }
  setNumberFormat(f) { this.cells((r, c) => this.sh.fmt.set(r + ':' + c, f)); return this; }
  setFontWeight() { return this; } setBackground() { return this; }
}
class Sheet {
  constructor(name) { this.name = name; this.d = new Map(); this.fmt = new Map(); this.maxC = 0; this.maxR = 0; this.frozen = 0; }
  key(r, c) { return r + ':' + c; }
  get(r, c) { const v = this.d.get(this.key(r, c)); return v === undefined ? '' : v; }
  put(r, c, x) {
    if (x === undefined || x === null) x = '';
    if (typeof x === 'string' && this.fmt.get(this.key(r, c)) !== '@') {
      /* Google Sheet tự hiểu chuỗi như người gõ vào */
      if (/^\s*-?\d+(\.\d+)?\s*$/.test(x) && x.trim() !== '') x = Number(x);
      else if (/^\d{4}-\d{2}-\d{2}$/.test(x.trim())) x = new Date(x.trim() + 'T00:00:00+07:00');
      else if (/^(TRUE|FALSE)$/i.test(x.trim())) x = x.trim().toUpperCase() === 'TRUE';
    } else if (this.fmt.get(this.key(r, c)) === '@' && typeof x !== 'string' && !(x instanceof Date)) x = x === '' ? '' : String(x);
    if (typeof x === 'string' && x.length > 50000) throw new Error('Ô quá dài (' + x.length + ' ký tự, tối đa 50.000)');
    if (x === '') this.d.delete(this.key(r, c)); else this.d.set(this.key(r, c), x);
    this.maxC = Math.max(this.maxC, c); this.maxR = Math.max(this.maxR, r);
  }
  getLastColumn() { let m = 0; for (const k of this.d.keys()) m = Math.max(m, +k.split(':')[1]); return m; }
  getLastRow() { let m = 0; for (const k of this.d.keys()) m = Math.max(m, +k.split(':')[0]); return m; }
  getMaxRows() { return 1000; }
  getRange(r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  setFrozenRows(n) { this.frozen = n; }
  deleteRow(r) { this.deleteRows(r, 1); }
  deleteRows(r, n) {
    const nd = new Map(), nf = new Map();
    for (const [k, v] of this.d) { const [rr, cc] = k.split(':').map(Number); if (rr < r) nd.set(k, v); else if (rr >= r + n) nd.set((rr - n) + ':' + cc, v); }
    for (const [k, v] of this.fmt) { const [rr, cc] = k.split(':').map(Number); if (rr < r) nf.set(k, v); else if (rr >= r + n) nf.set((rr - n) + ':' + cc, v); }
    this.d = nd; this.fmt = nf;
  }
}
const bytes = buf => Array.from(buf).map(b => (b > 127 ? b - 256 : b));
function fmtDate(d, tz, f) {
  const t = new Date(+d + 7 * 3600e3), p = (n, k = 2) => String(n).padStart(k, '0');   // Asia/Ho_Chi_Minh = UTC+7
  return f.replace('yyyy', t.getUTCFullYear()).replace('MM', p(t.getUTCMonth() + 1)).replace('dd', p(t.getUTCDate()));
}
class MayChu {
  constructor(file) {
    this.sheets = {}; this.props = {}; this.cache = {}; this.logs = [];
    const self = this;
    const ss = { getSheetByName: n => self.sheets[n] || null, insertSheet: n => (self.sheets[n] = new Sheet(n)), getUrl: () => 'https://docs.google.com/spreadsheets/d/GIA/edit', getId: () => 'GIA' };
    const g = {
      console, Date, Math, JSON, String, Number, Array, Object, Set, Map, Error, RegExp, parseInt, parseFloat,
      SpreadsheetApp: { getActiveSpreadsheet: () => ss },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      CacheService: { getScriptCache: () => ({ get: k => (self.cache[k] === undefined ? null : self.cache[k]), put: (k, v) => { self.cache[k] = String(v); }, remove: k => { delete self.cache[k]; } }) },
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => (self.props[k] === undefined ? null : self.props[k]), setProperty: (k, v) => { self.props[k] = String(v); } }) },
      Utilities: {
        DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
        computeDigest: (a, s) => bytes(crypto.createHash('sha256').update(String(s), 'utf8').digest()),
        computeHmacSha256Signature: (s, k) => bytes(crypto.createHmac('sha256', String(k)).update(String(s), 'utf8').digest()),
        formatDate: fmtDate, base64Encode: b => Buffer.from(b).toString('base64')
      },
      ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; }, getContent() { return this.s; } }) },
      Logger: { log: x => self.logs.push(String(x)) }
    };
    this.ctx = vm.createContext(g);
    vm.runInContext(fs.readFileSync(file || path.join(__dirname, '..', '..', 'apps-script', 'Code.gs'), 'utf8'), this.ctx, { filename: 'Code.gs' });
    /* const ở mức cao nhất của script không thành thuộc tính của ngữ cảnh: bọc lại để gọi được */
    vm.runInContext('this.__run = { doGet, doPost, caiDat, lamLaiTuDau };', this.ctx);
    this.chay = this.ctx.__run;
    this.chay.caiDat();
  }
  /* gửi một lệnh như web thật: có body thì POST JSON, không thì GET */
  goi(q, post) {
    const out = post ? this.chay.doPost({ postData: { contents: JSON.stringify(q) } }) : this.chay.doGet({ parameter: Object.fromEntries(Object.entries(q).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)])) });
    return JSON.parse(out.getContent());
  }
  /* đọc thô một tab (để kiểm kiểu dữ liệu trong Sheet) */
  tab(ten) { const s = this.sheets[ten]; if (!s) return []; const h = []; for (let c = 1; c <= s.getLastColumn(); c++) h.push(String(s.get(1, c))); const out = []; for (let r = 2; r <= s.getLastRow(); r++) { const o = {}; h.forEach((k, j) => { o[k] = s.get(r, j + 1); }); out.push(o); } return out; }
  datCaiDat(muc, gt) { const s = this.sheets.CaiDat; for (let r = 2; r <= s.getLastRow(); r++) if (s.get(r, 1) === muc) { s.put(r, 2, gt); return; } }
}
module.exports = { MayChu };
