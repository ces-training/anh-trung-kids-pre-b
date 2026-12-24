#!/usr/bin/env node
/* Chạy máy chủ giả trên http://127.0.0.1:8799/exec để thử trang quản trị và web nhà với Code.gs thật (dữ liệu nằm trong bộ nhớ, tắt là mất).
   node cong-cu/may-chu-gia/serve.js [cổng]        Không có PIN: tài khoản quản trị đầu tiên tạo thẳng, như máy chủ thật. */
'use strict';
const http = require('http'), { MayChu } = require('./mock');
let m = new MayChu();
const PORT = +process.argv[2] || 8799;
http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Content-Type': 'application/json; charset=utf-8' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    try {
      const u = new URL(req.url, 'http://x');
      if (u.pathname === '/__reset') { m = new MayChu(); res.writeHead(200, cors); return res.end('{"ok":true}'); }
      if (u.pathname === '/__tab') { res.writeHead(200, cors); return res.end(JSON.stringify(m.tab(u.searchParams.get('t')))); }
      const out = req.method === 'POST' ? m.chay.doPost({ postData: { contents: body } }) : m.chay.doGet({ parameter: Object.fromEntries(u.searchParams) });
      res.writeHead(200, cors); res.end(out.getContent());
    } catch (e) { res.writeHead(500, cors); res.end(JSON.stringify({ ok: false, err: String(e) })); }
  });
}).listen(PORT, '127.0.0.1', () => console.log('Máy chủ giả Pre B: http://127.0.0.1:' + PORT + '/exec'));
