/* Máy tự học thử 56 ngày web nhà: kiểm (1) nhãn người nói trùng chủ của tệp giọng phát ra, (2) mỗi lượt chạm có 3 tranh khác nhau và chọn được, (3) không lỗi JS, không tệp 404, không bước kẹt.
   Chạy: python3 -m http.server 8123 (ở gốc kho) rồi node cong-cu/vai-va-tranh/thu.js [thư mục chụp màn hình] */
const { chromium } = require('playwright'), W = +(process.env.W || 1280), H = +(process.env.H || 800), O = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: W, height: H } }), er = [], thieu = [];
  p.on('pageerror', e => er.push(e.message)); p.on('response', r => { if (r.status() >= 400 && r.url().includes('8123')) thieu.push(r.url()); });
  await p.goto('http://localhost:8123/nha/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.NK = []; const PB0 = window.PB;
    window.Audio = function (u) { const a = { play() { NK.push(['tieng', u.replace(/^.*media\//, '')]); setTimeout(() => a.onended && a.onended(), 4); return Promise.resolve(); }, pause() {}, duration: 1, currentTime: 1 }; fetch(u, { method: 'HEAD' }); return a; };
    PB0.speakTTS = t => { NK.push(['may', t]); return new Promise(r => setTimeout(r, 4)); }; PB0.wait = () => new Promise(r => setTimeout(r, 1)); PB0.confetti = () => {}; PB0.micTurn = async () => { NK.push(['mic']); await new Promise(r => setTimeout(r, 2)); };
  });
  const kq = { ngay: 0, buoc: 0, cham: 0, nhin: 0, lech: [], ket: [], may: {}, lap: [] };
  for (const u of ['O', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'R1', 'U7', 'U8', 'U9', 'U10', 'U12', 'R2']) {
    const ds = await p.evaluate(async u => { await PB.loadUnitG(u); return Object.keys(PB.unit.days).map(Number); }, u);
    for (const d of ds) {
      kq.ngay++;
      const r = await p.evaluate(async ([u, d]) => {
        const V = PBD.vai, out = { lech: [], ket: [], cham: [], may: [], buoc: 0, nhan: 0 }, TEN = Object.fromEntries(Object.entries(PB.WHO).map(([k, v]) => [v, k])), goc = PB.unit.days[d].steps;
        for (const st of goc) {
          if (['yt', 'game', 'market', 'show'].includes(st.t)) continue; out.buoc++;
          PB.unit.days[d].steps = [st]; NK.length = 0; document.getElementById('hthu')?.remove(); const h = document.createElement('div'); h.id = 'hthu'; document.body.appendChild(h);
          let xong = false; PB.runDayG(h, d, { from: 1, to: 2, onExit: () => { xong = true; } });
          let cu = 0, im = 0, truoc = '';
          for (let k = 0; k < 4000 && !xong; k++) {
            await new Promise(r => setTimeout(r, 3));
            /* nhãn so với tiếng */
            while (cu < NK.length) { const e = NK[cu++]; if (e[0] === 'may') out.may.push(u + d + ' ' + st.t + ': ' + e[1]);
              if (e[0] === 'tieng') { const chu = V.tep[e[1]], now = h.querySelector('.pbg-ln.now .who') || (h.querySelectorAll('.pbg-ln .who').length === 1 && h.querySelector('.pbg-ln .who')), bub = h.querySelector('.pb-bubble');
                let n = now ? now.textContent : bub && /^([^:]{2,8}): /.test(bub.textContent) ? RegExp.$1 : null; if (n && TEN[n] && !/Con nói/.test(n)) { out.nhan++; if (chu && TEN[n] !== chu && TEN[n] !== 'ke') out.lech.push(`${u} ngày ${d} ${st.t}/${st.sm || st.bk || ''}: nhãn ${n}, giọng ${chu} ${e[1]}`); if (TEN[n] === 'ke' && chu !== 'bong') out.lech.push('ke? ' + e[1]); } } }
            const ar = h.querySelector('.pbg-area'), op = ar ? [...ar.children].filter(x => x.tagName === 'BUTTON') : [];
            if (op.length && !ar.dataset.xong) { const im_ = op.map(x => x.querySelector('img')?.getAttribute('src')?.replace(/^.*media\//, '')); out.cham.push([st.t, st.sm || st.bk, (h.querySelector('.pbg-ln,.pb-bubble,.pbg-letter') || {}).textContent, im_]); ar.dataset.xong = 1; for (const x of op) { x.click(); if (x.classList.contains('right')) { out.cham.at(-1).push(im_[op.indexOf(x)]); break; } } im = 0; }
            const s = h.textContent + NK.length; if (s === truoc) im++; else { im = 0; truoc = s; }
            if (im > 12) { const nx = [...h.querySelectorAll('button')].filter(x => /Tiếp|Xong/.test(x.textContent) && !x.disabled && !x.hidden)[0]; if (nx) { nx.click(); im = 0; continue; } }
            if (im > 400) { out.ket.push(`${u} ngày ${d} ${st.t}/${st.sm || st.bk || ''}: ${h.textContent.slice(0, 80)}`); break; }
          }
          PB.newRun();
        }
        PB.unit.days[d].steps = goc; return out;
      }, [u, d]);
      kq.buoc += r.buoc; kq.nhan = (kq.nhan || 0) + r.nhan; kq.lech.push(...r.lech); kq.ket.push(...r.ket); r.may.forEach(m => kq.may[m] = 1); kq.cham += r.cham.length;
      for (const c of r.cham) { if (new Set(c[3]).size !== c[3].length || c[3].length < 3) kq.lap.push(u + d + ' ' + JSON.stringify(c)); if (process.env.CT) console.log(u, d, JSON.stringify(c)); }
    }
  }
  console.log('ngày', kq.ngay, 'bước', kq.buoc, 'lượt chạm', kq.cham, 'lần so nhãn–giọng', kq.nhan); console.log('LỆCH nhãn–giọng', new Set(kq.lech).size, [...new Set(kq.lech)].slice(0, 40)); console.log('trùng tranh', kq.lap); console.log('KẸT', kq.ket); console.log('giọng máy', Object.keys(kq.may)); console.log('lỗi JS', [...new Set(er)], '404', [...new Set(thieu)]); await b.close();
})();
