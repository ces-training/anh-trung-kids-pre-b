/* Pre B · web nhà · Phòng đổi quà. SINH TỰ ĐỘNG bởi cong-cu/qua/build_qua.py từ mã mẫu CES (qua.js + qua-choi.js, kho cuoc-thi, chỉ đọc). Đừng sửa tay. */
(function () {

/* ===== LỚP NỐI: web nhà Pre B <-> Phòng đổi quà của CES ===== */
const R_ = window.PB_ROOT || '';
let app = null;
const PBQ_LS = 'pb_shop_p';
const P = (function () { try { const v = JSON.parse(localStorage.getItem(PBQ_LS) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
function save() { try { qcMark(); localStorage.setItem(PBQ_LS, JSON.stringify(P)); } catch (e) {} }
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const KID = window.PB_KID && window.PB_KID.id ? { id: String(window.PB_KID.id), group: 'pb', name: window.PB_KID.ten || 'Bé', temp: false } : { id: 'pb', group: 'pb', name: 'Bé', temp: true };
const PB_K = window.PB_K || '';
const GROUPS = { pb: { name: 'Pre B' } };
const TEACHER = false, DEMO = false, STARTED = true, PER = 1;
const SCORE_API = (KID.temp ? '' : (window.PB_API || '')), ZALO_LINK = '';
const CHANG = 1, CHANG_SO = 1, CHANG_A = 0, CHANG_B = 60;
function changMoLuc() { let t = +lsGet('pb_shop_t0', 0); if (!t) { t = Date.now(); lsSet('pb_shop_t0', t); } return t; }
function myPoints() { return window.PB && PB.totalStars ? PB.totalStars() : 0; }
function doneCount() { return window.PB && PB.totalDays ? PB.totalDays() : 0; }
function isDone() { return false; }
function jAll() { return { les: doneCount(), zoom: 0 }; }
function askProfile() {}
function demoGate() {}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg) {
  const old = document.querySelector('.pbq-toast'); if (old) old.remove();
  const t = document.createElement('div'); t.className = 'toast pbq-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
}
function confetti(n) {
  if (window.PB && PB.reduced && PB.reduced()) return;
  const em = ['⭐', '🎈', '✨', '🎉', '💛'], box = document.createElement('div'); box.className = 'pbq-conf'; document.body.appendChild(box);
  for (let i = 0; i < Math.min(n || 20, 40); i++) { const s = document.createElement('span'); s.textContent = em[i % em.length];
    s.style.left = (4 + Math.random() * 92) + '%'; s.style.animationDelay = (Math.random() * .5) + 's'; s.style.fontSize = (18 + Math.random() * 16) + 'px'; box.appendChild(s); }
  setTimeout(() => box.remove(), 2600);
}
function updateStars() { if (window.PB && PB.refreshStars) PB.refreshStars(); const w = document.querySelector('.q-wallet'); if (w) w.outerHTML = qWalletHTML(); }
function bumpStars() { updateStars(); const w = document.querySelector('.q-left'); if (w) { w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump'); } }
let qvoice = null;
function voicePlay(src, o) {
  o = o || {};
  try { if (qvoice) { qvoice.onended = null; qvoice.pause(); } } catch (e) {}
  if (!src) { if (o.onerr) setTimeout(o.onerr, 0); return null; }
  const url = /^(https?:|data:|blob:|\.\.?\/|\/)/.test(src) ? src : R_ + src;
  let a; try { a = new Audio(url); } catch (e) { if (o.onerr) o.onerr(); return null; }
  qvoice = a; a.onended = () => { if (o.onend) o.onend(); }; a.onerror = () => { if (o.onerr) o.onerr(); };
  try { const p = a.play(); if (p && p.catch) p.catch(() => { if (o.onerr) o.onerr(); }); } catch (e) { if (o.onerr) o.onerr(); }
  return a;
}
/* Cô Hươu nói tiếng Việt: chỉ phát khi câu đó đã có bản thu; chưa có thì để im (không dùng giọng máy). */
function hdSay(t) {
  try { const s = Array.isArray(t) ? t[0] : t; const p = window.PB && PB.viPath && PB.viPath(s); if (p) voicePlay(PB.mediaUrl(p)); } catch (e) {}
}
function tone(seq) {
  if (!window.PB || !PB.tone) return; let at = 0;
  (seq || []).forEach(n => { setTimeout(() => PB.tone(n[0], n[1], n[2], .07), at * 1000); at += n[1] * .9; });
}
const sfx = {
  pop: () => PB.sfx && PB.sfx.pop(), ok: () => PB.sfx && PB.sfx.ok(), no: () => PB.sfx && PB.sfx.no(),
  win: () => tone([[523, .1, 'sine'], [659, .1, 'sine'], [784, .1, 'sine'], [1047, .22, 'sine']]),
  coin: () => tone([[988, .07, 'square'], [1319, .16, 'square']])
};
function hubTile(o) {
  const st = `background:${o.bg || '#fff'} url('${o.img}') ${o.pos || '50% 50%'}/${o.size || 'contain'} no-repeat`;
  const lb = `<div class="ht-lb">${o.t}<small>${o.sub || ''}</small></div>`, bd = o.badge ? `<span class="ht-badge">${o.badge}</span>` : '';
  if (o.soon) return `<div class="ht pbq-ht lock" aria-disabled="true" style="--tc:${o.c || '#8A94A0'}"><div class="ht-img" style="${st}"></div><div class="ht-lb">${o.t}<small>Sắp có</small></div></div>`;
  return `<button class="ht pbq-ht" type="button" data-href="${o.href}" style="--tc:${o.c || '#E3262E'}"><div class="ht-img" style="${st}"></div>${lb}${bd}</button>`;
}
let curHash = '#/qua';
function route() {
  if (!app || !app.isConnected) return;
  const m = /^#\/qua(?:\/([\w-]+))?/.exec(curHash); let sub = (m && m[1]) || '';
  viewQua(sub);
  try { const sc = app.closest('.screen'); if (sc && sc.scrollIntoView) sc.scrollIntoView({ block: 'start' }); window.scrollTo(0, 0); } catch (e) {}
}

/* ===== qua.js ===== */
/* =====================================================================
   PHÒNG ĐỔI QUÀ – ví sao, nuôi thú cưng, nuôi quái vật, avatar, quà thật, học bổng.
   Giá sao và điều kiện theo "Quy chế đổi sao" (bản 22/10/2026) – sửa ở khối Q_ dưới đây.
   Trạng thái lưu trong P._shop, đồng bộ lên máy chủ cùng tiến độ học.
   Tổng sao đã kiếm (Bảng vàng) không bị trừ khi đổi quà; chỉ "sao trong ví" bị trừ.
   ===================================================================== */
const Q_IMG = R_ + 'assets/qua/';
const Q_RULE = {petAdopt:60, feed:5, play:10, careDay:3, petG:[8,20],
                egg:40, candy:8, candyDay:3, candyE:2, perLesson:3, monE:[6,18],
                outfit:30, giftMinLessons:12, giftMax:2};
const PET_SP = {cun:{n:'Cún con'}, meo:{n:'Mèo con'}, gautruc:{n:'Gấu trúc'}};
const MON_SP = {lua:{n:'Lửa Nhỏ', c:'#E3262E'}, nuoc:{n:'Giọt Nước', c:'#2F9BD6'}, la:{n:'Mầm Lá', c:'#3BB273'}};
const AVA_CHAR = {bong:'Bông', anna:'Anna', leo:'Leo', xiaomei:'Xiaomei'};
const AVA_OUT = {'':'Đồ thường', tham_hiem:'Nhà thám hiểm', phi_hanh:'Phi hành gia', sieu_nhan:'Siêu anh hùng'};
const AVA_BG = {
  studio:{n:'Sân khấu', img:Q_IMG+'bg_avatar.webp', p:0},
  vuon:{n:'Vườn thú cưng', img:Q_IMG+'bg_vuon.webp', p:20},
  quai:{n:'Đồng cỏ quái vật', img:Q_IMG+'bg_quai.webp', p:20},
  phong:{n:'Phòng quà', img:Q_IMG+'bg_phong.webp', p:20},
  seed:{n:'Thế giới của bé', img:R_+'assets/ui/the_gioi_seed.webp', p:20}};
const AVA_FR = {none:{n:'Trắng', p:0}, vang:{n:'Vàng', p:15}, cauvong:{n:'Cầu vồng', p:25}, sao:{n:'Sao lấp lánh', p:30}, vuongmien:{n:'Vương miện', p:40}};
const GIFTS = [
  {id:'sticker', n:'Bộ sticker hoạt hình', vnd:'5.000đ', p:60}, {id:'tay', n:'Tẩy hình con vật', vnd:'5.000đ', p:60},
  {id:'but_chi', n:'Bút chì đầu thú', vnd:'5.000đ', p:60},     {id:'kep_toc', n:'Kẹp tóc nơ', vnd:'10.000đ', p:100},
  {id:'moc_khoa', n:'Móc khoá thú bông', vnd:'10.000đ', p:100}, {id:'so_tay', n:'Sổ tay mini', vnd:'10.000đ', p:100},
  {id:'dat_nan', n:'Đất nặn 6 màu', vnd:'15.000đ', p:140},      {id:'sap_mau', n:'Sáp màu 12 màu', vnd:'15.000đ', p:140},
  {id:'xe', n:'Xe kéo trớn mini', vnd:'15.000đ', p:140},        {id:'rubik', n:'Rubik 3x3', vnd:'20.000đ', p:180},
  {id:'hop_but', n:'Hộp bút hình thú', vnd:'20.000đ', p:180}];
const HB = [
  {id:'dong', n:'Học bổng Đồng', p:120, vnd:'300.000đ', les:24, zoom:0, c:'#B8742F'},
  {id:'bac',  n:'Học bổng Bạc',  p:170, vnd:'600.000đ', les:40, zoom:0, c:'#7D8DA3'},
  {id:'vang', n:'Học bổng Vàng', p:220, vnd:'1.000.000đ', les:54, zoom:0, c:'#C99A00'}];
const Q_ST = {cho:'Chờ cô kiểm tra', duyet:'Đã duyệt', da_trao:'Đã trao', tu_choi:'Không duyệt · đã hoàn sao'};

/* ---------- ví sao ---------- */
function shop(){
  const s = (P._shop && typeof P._shop==='object') ? P._shop : (P._shop = {});
  s.spent = +s.spent || 0; s.own = s.own || {}; s.pets = s.pets || []; s.mons = s.mons || []; s.orders = s.orders || [];
  s.ava = s.ava || {c:'bong', o:'', bg:'studio', fr:'none'};
  return s;
}
function qSave(){ shop().t = Date.now(); save(); }
function qEarned(){ return myPoints() + qZoomSao(); }
/* Sao từ Lớp Zoom một màn: cô cộng cuối ngày Zoom (tab "Sao Zoom" trên Sheet), web hỏi máy chủ ?action=zoomsao.
   Chỉ cộng vào ví (Phòng đổi quà), không cộng vào Xếp hạng. Máy chủ chưa lên v16 thì trả bảng vàng, không có trường sao: coi như 0. */
function qZoomSao(){ const z=lsGet('lle3-zoomsao',null); return (z && KID && KID.id && z.id===KID.id && !DEMO && !TEACHER) ? (+z.n||0) : 0; }
let qZoomT=0;
async function qZoomPull(){
  if(typeof SCORE_API==='undefined' || !SCORE_API || DEMO || TEACHER || !KID || !KID.id || KID.temp) return;
  if(Date.now()-qZoomT<60000) return; qZoomT=Date.now();
  try{ const r=await fetch(SCORE_API+'?action=zoomsao&id='+encodeURIComponent(KID.id)+'&k='+encodeURIComponent(PB_K)); const j=await r.json();
    if(!j || typeof j.sao!=='number') return;
    const old=qZoomSao(); lsSet('lle3-zoomsao',{id:KID.id, n:j.sao, t:Date.now()});
    if(j.sao>old){ updateStars(); bumpStars(); toast('🎉 Cô vừa cộng '+(j.sao-old)+' ⭐ cho con!'); }
    else if(j.sao!==old) updateStars();
  }catch(e){}
}
window.addEventListener('load', ()=>setTimeout(qZoomPull, 1500));
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) qZoomPull(); });
function qWallet(){ return Math.max(0, qEarned() - shop().spent); }
function qGroup(){ return KID && GROUPS[KID.group] ? KID.group : 'seed'; }
function qLessons(){ return doneCount(qGroup()); }
function qZooms(){ return typeof jAll==='function' ? jAll(qGroup()).zoom : [0,1].filter(r=>isDone(qGroup(), r*PER+PER-1)).length; }   /* Zoom + Tổng kết của cả 7 chặng */
function qToday(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function qDaysSince(day){ if(!day) return 99; return Math.round((Date.parse(qToday())-Date.parse(day))/864e5); }
function qNoStars(n){
  sfx.no(); toast(`Con cần ${n} ⭐, trong ví con có ${qWallet()} ⭐. Con học thêm để kiếm sao nhé!`);
  hdSay('Con chưa đủ sao. Con học thêm để kiếm sao nhé!');
}
function qSpend(n){
  if(qWallet() < n){ qNoStars(n); return false; }
  shop().spent += n; qSave(); sfx.coin(); bumpStars(); return true;
}
function qWalletHTML(){
  return `<div class="q-wallet"><span><small>Đã kiếm</small><b>⭐ ${qEarned()}</b></span><span><small>Đã đổi</small><b>${shop().spent}</b></span><span class="q-left"><small>Trong ví</small><b>⭐ ${qWallet()}</b></span></div>`;
}

/* ---------- avatar ---------- */
function avaSrc(a){ a=a||shop().ava; return a.o ? `${Q_IMG}ava_${a.c}_${a.o}.webp` : `${Q_IMG}kids_${a.c}_a.webp`; }
function avaBg(a){ a=a||shop().ava; return (AVA_BG[a.bg]||AVA_BG.studio).img; }
function qSide(){
  if(typeof qZoomPull==='function') qZoomPull();   // bé vừa đăng nhập: hỏi sao Zoom (tối đa 1 lần/phút)
  const b=document.getElementById('sdKid'); if(!b) return;
  const a=shop().ava, im=b.querySelector('.ava-mini');
  const html=`<span class="ava-mini fr-${a.fr}" style="background-image:url('${avaBg(a)}')"><img src="${avaSrc(a)}" alt=""></span>`;
  if(im) im.outerHTML=html; else { const old=b.querySelector('img'); if(old) old.outerHTML=html; }
}

/* ---------- cổng ba mẹ: phép nhân để chắc người lớn xác nhận ---------- */
function parentGate(title, detail, ok){
  const a=6+Math.floor(Math.random()*4), b=6+Math.floor(Math.random()*4);
  const ov=document.createElement('div'); ov.className='overlay pp';
  ov.innerHTML=`<div class="modal pp-box q-gate" role="dialog" aria-label="Cổng ba mẹ"><button class="pp-x" aria-label="Đóng">✕</button>
    <h3>👨‍👩‍👧 Cổng ba mẹ</h3><p class="q-gate-what"><b>${esc(title)}</b><br>${detail}</p>
    <p>Ba mẹ trả lời để xác nhận: <b class="q-gate-q">${a} × ${b} = ?</b></p>
    <div class="row"><input class="q-gate-in" type="number" inputmode="numeric" aria-label="Kết quả"><button class="btn g" id="qGateOk">Xác nhận</button></div>
    <small class="q-gate-note">Sao được trừ ngay khi tạo phiếu. Ba mẹ đưa mã phiếu cho cô ở lớp để nhận.</small></div>`;
  document.body.appendChild(ov);
  const close=()=>ov.remove(), inp=ov.querySelector('input');
  ov.querySelector('.pp-x').onclick=close; ov.addEventListener('click',e=>{ if(e.target===ov) close(); });
  const go=()=>{ if(+inp.value===a*b){ close(); ok(); } else { sfx.no(); inp.value=''; inp.focus(); toast('Chưa đúng. Ba mẹ thử lại nhé!'); } };
  ov.querySelector('#qGateOk').onclick=go; inp.onkeydown=e=>{ if(e.key==='Enter') go(); };
  setTimeout(()=>inp.focus(), 50);
}
function qCanReal(){
  if(DEMO){ demoGate('qua'); return false; }
  if(TEACHER){ toast('Chế độ giáo viên chỉ xem thử, không đổi quà thật và học bổng.'); return false; }
  return true;
}
function qCode(prefix){ const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s=''; for(let i=0;i<4;i++) s+=A[Math.floor(Math.random()*A.length)]; return prefix+'-'+s; }
function qOrder(kind, item){
  const s=shop(); if(!qSpend(item.p)) return;
  const o={code:qCode(kind==='hb'?'HB':'QUA'), kind, id:item.id, n:item.n, p:item.p, at:Date.now(), st:'cho'};
  s.orders.unshift(o); qSave();
  if(SCORE_API){
    const body=JSON.stringify({action:'redeem', k:PB_K, id:KID.id, name:KID.name, acct:KID.acct||'', group:qGroup(), code:o.code, kind, item:item.id, itemName:item.n+(item.vnd?' ('+item.vnd+')':''),
      cost:item.p, earned:qEarned(), spent:s.spent, lessons:qLessons(), zooms:qZooms()});
    try{ fetch(SCORE_API,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body}).catch(()=>{}); }catch(e){}
  }
  route(); sfx.win(); confetti(24); hdSay('Cảm ơn ba mẹ. Ba mẹ đưa mã phiếu cho cô ở lớp nhé.');
  const ov=document.createElement('div'); ov.className='overlay pp';
  ov.innerHTML=`<div class="modal pp-box q-done" role="dialog"><button class="pp-x" aria-label="Đóng">✕</button>
    <img src="${kind==='hb'?Q_IMG+'hocbong.webp':Q_IMG+'gift_'+item.id+'.webp'}" alt="">
    <h3>Đã tạo phiếu ${o.code}</h3><p><b>${esc(item.n)}</b> · ${item.p} ⭐</p>
    <p>Ba mẹ đưa mã phiếu này cho cô ở lớp (hoặc chụp màn hình gửi cô). Cô kiểm tra tiến độ học của con rồi trao quà.</p>
    <div class="row"><a class="btn y" href="#/qua/phieu">🧾 Phiếu của con</a></div></div>`;
  document.body.appendChild(ov);
  const close=()=>ov.remove(); ov.querySelector('.pp-x').onclick=close; ov.addEventListener('click',e=>{ if(e.target===ov||e.target.closest('a')) close(); });
}
/* hỏi máy chủ trạng thái phiếu; phiếu bị từ chối thì hoàn sao */
let qChecked=0;
async function qSyncOrders(force){
  if(DEMO || !SCORE_API || !KID || !KID.id || KID.temp || TEACHER) return;
  const s=shop(); if(!s.orders.some(o=>o.st==='cho'||o.st==='duyet')) return;
  if(!force && Date.now()-qChecked<60000) return; qChecked=Date.now();
  try{
    const r=await fetch(`${SCORE_API}?action=orders&id=${encodeURIComponent(KID.id)}&k=${encodeURIComponent(PB_K)}`); const j=await r.json();
    if(!j || !Array.isArray(j.orders)) return;
    let ch=false;
    j.orders.forEach(x=>{ const o=s.orders.find(o=>o.code===x.code); if(!o || !Q_ST[x.status] || o.st===x.status) return;
      if(x.status==='tu_choi' && !o.ref){ s.spent=Math.max(0, s.spent-o.p); o.ref=true; }
      o.st=x.status; o.note=x.note||''; ch=true; });
    if(ch){ qSave(); if(/^#\/qua/.test(location.hash)) route(); }
  }catch(e){}
}

/* ---------- khung chung của các phòng ---------- */
let qSpoke={};
function qSay(key, lines){ if(!STARTED || qSpoke[key]) return; qSpoke[key]=true; hdSay(lines); }
function qFrame(title, body, cls){
  document.body.classList.add('hub');
  app.innerHTML=`<div class="pbq-screen qscr ${cls||''}">
    <div class="q-top"><a class="q-back" href="#/qua" aria-label="Về Phòng đổi quà">🎁</a><h2>${title}</h2>${qWalletHTML()}</div>
    <div class="q-body">${body}</div></div>`;
}
function qFloat(el, txt){
  const r=el.getBoundingClientRect(), f=document.createElement('span'); f.className='q-float'; f.textContent=txt;
  f.style.left=(r.left+r.width/2)+'px'; f.style.top=(r.top+r.height*0.35)+'px'; document.body.appendChild(f); setTimeout(()=>f.remove(),1300);
}

/* ---------- sảnh Phòng đổi quà ---------- */
function viewQua(sub){
  if(sub==='thu-cung') return viewPets();
  if(sub==='quai-vat') return viewMons();
  if(sub==='avatar') return viewAvatar();
  if(sub==='qua-that') return viewGifts();
  if(sub==='hoc-bong') return viewHB();
  if(sub==='phieu') return viewOrders();
  const s=shop(), p=s.pets[s.petSel||0], m=s.mons[s.monSel||0];
  document.body.classList.add('hub');
  app.innerHTML=`<div class="pbq-screen qscr qhub">
    <div class="q-top"><span class="q-back">🎁</span><h2>Phòng đổi quà</h2>${qWalletHTML()}</div>
    <div class="q-grid">
      ${hubTile({href:'#/qua/thu-cung', img:p?petImg(p):Q_IMG+'pet_cun_2.webp', size:'auto 86%', pos:'50% 90%', bg:'#E3F5D2', c:'#3BB273', t:'Nuôi thú cưng', sub:p?`${PET_SP[p.sp].n} · ${petStageName(p)}`:'Nhận nuôi miễn phí 1 bạn', badge:p?'':'Miễn phí'})}
      ${hubTile({href:'#/qua/quai-vat', img:m?monImg(m):Q_IMG+'mon_lua_2.webp', size:'auto 86%', pos:'50% 90%', bg:'#EDE4FF', c:'#7B5CD6', t:'Nuôi quái vật', sub:m?`${MON_SP[m.sp].n} · ${monStageName(m)}`:`Trứng ${Q_RULE.egg} ⭐ · lớn lên khi con học`})}
      ${hubTile({href:'#/qua/avatar', img:avaSrc(), size:'auto 92%', pos:'50% 100%', bg:'#FFE4EC', c:'#E3487A', t:'Avatar của con', sub:'Trang phục · nền · khung'})}
      ${hubTile({href:'#/qua/qua-that', img:Q_IMG+'gift_rubik.webp', size:'auto 70%', pos:'50% 60%', bg:'#FFF1CC', c:'#F28C00', t:'Quà thật', sub:'Quà 5.000–20.000đ · 120–350 ⭐'})}
      ${hubTile({href:'#/qua/hoc-bong', img:Q_IMG+'hocbong.webp', size:'auto 76%', pos:'50% 60%', bg:'#FFF8E1', c:'#C99A00', t:'Học bổng', sub:'Khoá học Anh – Trung tại CES'})}
      ${hubTile({href:'#/qua/phieu', img:Q_IMG+'gift_so_tay.webp', size:'auto 70%', pos:'50% 60%', bg:'#E4F0FF', c:'#2F6FD6', t:'Phiếu & quy chế', sub:s.orders.length?`${s.orders.length} phiếu của con`:'Cách đổi sao'})}
    </div></div>`;
  qSay('hub', 'Chào mừng con đến Phòng đổi quà! Con dùng sao kiếm được khi học để nuôi thú cưng, nuôi quái vật, chọn trang phục, hoặc đổi quà thật.');
  qSyncOrders();
}

/* ---------- thú cưng ---------- */
function petStage(p){ return p.g>=Q_RULE.petG[1]?3:(p.g>=Q_RULE.petG[0]?2:1); }
function petStageName(p){ return ['','Bé xíu','Lớn rồi','Trưởng thành'][petStage(p)]; }
function petImg(p){ return `${Q_IMG}pet_${p.sp}_${petStage(p)}.webp`; }
function viewPets(){
  const s=shop(); let sel=Math.min(s.petSel||0, Math.max(0,s.pets.length-1)); const p=s.pets[sel];
  const list=Object.keys(PET_SP).map(sp=>{ const k=s.pets.findIndex(x=>x.sp===sp), own=k>=0, x=s.pets[k];
    const price=s.pets.length?Q_RULE.petAdopt:0;
    return `<button class="q-card ${own&&k===sel?'on':''}" data-sp="${sp}" data-k="${k}" type="button">
      <img src="${own?petImg(x):Q_IMG+'pet_'+sp+'_1.webp'}" alt=""><b>${PET_SP[sp].n}</b>
      <span class="q-price ${own?'own':''}">${own?petStageName(x):(price?price+' ⭐':'Miễn phí')}</span></button>`; }).join('');
  let stage;
  if(p){
    const st=petStage(p), nxt=Q_RULE.petG[st-1], prev=st===1?0:Q_RULE.petG[st-2], care=p.d===qToday()?p.n:0, miss=qDaysSince(p.last)>=2;
    stage=`<div class="q-stage" style="background-image:url('${Q_IMG}bg_vuon.webp')">
      <div class="q-plate"><b>${PET_SP[p.sp].n}</b><span>${petStageName(p)}</span></div>
      <div class="q-meters"><div class="q-meter"><small>Lớn lên</small><i><u style="width:${st===3?100:Math.round((p.g-prev)/(nxt-prev)*100)}%"></u></i></div>
        <div class="q-mood">${miss?'🥺 Bạn ấy nhớ con!':'😊 Bạn ấy đang vui'}</div></div>
      <img class="q-crit pet s${st}" id="qCrit" src="${petImg(p)}" alt="${PET_SP[p.sp].n}">
      <div class="q-acts"><button class="q-act" id="qFeed" type="button">🍖<b>Cho ăn</b><span>${Q_RULE.feed} ⭐</span></button>
        <button class="q-act" id="qPlay" type="button">🎾<b>Chơi cùng</b><span>${Q_RULE.play} ⭐</span></button></div>
      <div class="q-care">Hôm nay: ${care}/${Q_RULE.careDay} lần chăm</div></div>`;
  } else {
    stage=`<div class="q-stage empty" style="background-image:url('${Q_IMG}bg_vuon.webp')"><div class="q-empty">🐾 Con chọn một bạn bên phải để nhận nuôi nhé!<br><small>Bạn đầu tiên được tặng miễn phí.</small></div></div>`;
  }
  qFrame('🐶 Nuôi thú cưng', `${stage}<div class="q-side"><h4>Các bạn thú cưng</h4><div class="q-cards">${list}</div>
    <p class="q-hint">Cho ăn: +1 · Chơi cùng: +2 điểm lớn. Đủ ${Q_RULE.petG[0]} điểm bạn ấy lớn, đủ ${Q_RULE.petG[1]} điểm bạn ấy trưởng thành. Mỗi ngày chăm tối đa ${Q_RULE.careDay} lần.</p></div>`, 'qpet');
  app.querySelectorAll('.q-card').forEach(b=>b.onclick=()=>{
    const sp=b.dataset.sp, k=+b.dataset.k;
    if(k>=0){ s.petSel=k; qSave(); sfx.pop(); return viewPets(); }
    const price=s.pets.length?Q_RULE.petAdopt:0;
    if(price && !qSpend(price)) return;
    s.pets.push({sp, g:0, d:'', n:0, last:qToday()}); s.petSel=s.pets.length-1; qSave(); sfx.win(); confetti(16);
    toast(`Con đã nhận nuôi ${PET_SP[sp].n}! 🎉`); viewPets(); hdSay('Con cho bạn ấy ăn hoặc chơi cùng để bạn ấy lớn lên nhé.');
  });
  if(p){
    const care=(kind)=>{
      if(p.d!==qToday()){ p.d=qToday(); p.n=0; }
      if(p.n>=Q_RULE.careDay){ sfx.no(); toast('Bạn ấy đã chơi đủ hôm nay rồi. Ngày mai con quay lại nhé!'); hdSay('Bạn ấy đã chơi đủ hôm nay rồi. Ngày mai con quay lại nhé!'); return; }
      const cost=kind==='feed'?Q_RULE.feed:Q_RULE.play; if(!qSpend(cost)) return;
      const before=petStage(p); p.g+=kind==='feed'?1:2; p.n++; p.last=qToday(); qSave();
      const el=document.getElementById('qCrit'); qFloat(el, kind==='feed'?'😋 +1':'💖 +2');
      if(petStage(p)>before){ setTimeout(()=>{ sfx.win(); confetti(30); hdSay('Hoan hô! Bạn ấy lớn lên rồi!'); viewPets(); }, 700); }
      else { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); setTimeout(viewPets, 900); }
    };
    document.getElementById('qFeed').onclick=()=>care('feed');
    document.getElementById('qPlay').onclick=()=>care('play');
  }
  qSay('pet', s.pets.length?'Con cho bạn ấy ăn hoặc chơi cùng để bạn ấy lớn lên nhé.':'Con chọn một bạn thú cưng để nhận nuôi nhé. Bạn đầu tiên được tặng miễn phí!');
}

/* ---------- quái vật: lớn lên nhờ con học ---------- */
function monSince(m){ return Math.max(0, doneCount(m.g||qGroup()) - m.base); }
function monEnergy(m){ const k=monSince(m); return k>=1 ? Q_RULE.perLesson*k + (m.c||0) : 0; }
function monStage(m){ if(monSince(m)<1) return 0; const e=monEnergy(m); return e>=Q_RULE.monE[1]?3:(e>=Q_RULE.monE[0]?2:1); }
function monStageName(m){ return ['Trứng','Bé con','Lớn rồi','Tiến hoá'][monStage(m)]; }
function monImg(m){ return `${Q_IMG}mon_${m.sp}_${monStage(m)}.webp`; }
function viewMons(){
  const s=shop(); let sel=Math.min(s.monSel||0, Math.max(0,s.mons.length-1)); const m=s.mons[sel];
  const list=Object.keys(MON_SP).map(sp=>{ const k=s.mons.findIndex(x=>x.sp===sp), own=k>=0, x=s.mons[k];
    return `<button class="q-card ${own&&k===sel?'on':''}" data-sp="${sp}" data-k="${k}" type="button" style="--mc:${MON_SP[sp].c}">
      <img src="${own?monImg(x):Q_IMG+'mon_'+sp+'_0.webp'}" alt=""><b>${MON_SP[sp].n}</b>
      <span class="q-price ${own?'own':''}">${own?monStageName(x):Q_RULE.egg+' ⭐'}</span></button>`; }).join('');
  let stage;
  if(m){
    const st=monStage(m), e=monEnergy(m), cd=m.d===qToday()?m.n:0;
    if(st>0 && !m.seen){ m.seen=true; qSave(); setTimeout(()=>{ sfx.win(); confetti(30); hdSay('Ôi, trứng nở rồi!'); }, 300); }
    const lo=st<=1?0:(st===2?Q_RULE.monE[0]:Q_RULE.monE[1]), hi=st<=1?Q_RULE.monE[0]:Q_RULE.monE[1];
    stage=`<div class="q-stage" style="background-image:url('${Q_IMG}bg_quai.webp')">
      <div class="q-plate" style="--pc:${MON_SP[m.sp].c}"><b>${MON_SP[m.sp].n}</b><span>${monStageName(m)}</span></div>
      <div class="q-meters">${st===0?`<div class="q-mood">🥚 Con học xong 1 ngày thì trứng nở!</div>`
        :`<div class="q-meter"><small>Năng lượng ${e}</small><i><u style="width:${st===3?100:Math.round((e-lo)/(hi-lo)*100)}%"></u></i></div><div class="q-mood">⚡ Mỗi ngày học xong +${Q_RULE.perLesson}</div>`}</div>
      <img class="q-crit mon s${st} ${st===0?'egg':''}" id="qCrit" src="${monImg(m)}" alt="${MON_SP[m.sp].n}">
      <div class="q-acts"><button class="q-act" id="qCandy" type="button" ${st===0?'disabled':''}>🍬<b>Kẹo năng lượng</b><span>${Q_RULE.candy} ⭐ · +${Q_RULE.candyE}</span></button>
        <a class="q-act learn" href="#/hoc">📚<b>Đi học</b><span>+${Q_RULE.perLesson} mỗi ngày</span></a></div>
      <div class="q-care">${st===0?'Trứng đang được ấp…':`Kẹo hôm nay: ${cd}/${Q_RULE.candyDay}`}</div></div>`;
  } else {
    stage=`<div class="q-stage empty" style="background-image:url('${Q_IMG}bg_quai.webp')"><div class="q-empty">🥚 Con chọn một quả trứng bên phải nhé!<br><small>Học xong 1 ngày là trứng nở, càng học quái vật càng lớn.</small></div></div>`;
  }
  qFrame('👾 Nuôi quái vật', `${stage}<div class="q-side"><h4>Trứng quái vật</h4><div class="q-cards">${list}</div>
    <p class="q-hint">Quái vật lớn lên khi con học: mỗi ngày học xong +${Q_RULE.perLesson} năng lượng. Đủ ${Q_RULE.monE[0]} năng lượng quái vật lớn, đủ ${Q_RULE.monE[1]} năng lượng quái vật tiến hoá.</p></div>`, 'qmon');
  app.querySelectorAll('.q-card').forEach(b=>b.onclick=()=>{
    const sp=b.dataset.sp, k=+b.dataset.k;
    if(k>=0){ s.monSel=k; qSave(); sfx.pop(); return viewMons(); }
    if(!qSpend(Q_RULE.egg)) return;
    s.mons.push({sp, g:qGroup(), base:qLessons(), c:0, d:'', n:0}); s.monSel=s.mons.length-1; qSave(); confetti(12);
    toast(`Con đã nhận trứng ${MON_SP[sp].n}! 🥚`); viewMons(); hdSay('Mỗi ngày con học xong, quái vật của con lại lớn thêm.');
  });
  const cb=document.getElementById('qCandy');
  if(m && cb) cb.onclick=()=>{
    if(m.d!==qToday()){ m.d=qToday(); m.n=0; }
    if(m.n>=Q_RULE.candyDay){ sfx.no(); toast('Hôm nay quái vật ăn đủ kẹo rồi. Con đi học để quái vật lớn thêm nhé!'); return; }
    if(!qSpend(Q_RULE.candy)) return;
    const before=monStage(m); m.c=(m.c||0)+Q_RULE.candyE; m.n++; qSave(); qFloat(document.getElementById('qCrit'), '⚡ +'+Q_RULE.candyE);
    if(monStage(m)>before) setTimeout(()=>{ sfx.win(); confetti(30); hdSay('Hoan hô! Bạn ấy lớn lên rồi!'); viewMons(); }, 700);
    else setTimeout(viewMons, 900);
  };
  qSay('mon', s.mons.length?'Mỗi ngày con học xong, quái vật của con lại lớn thêm.':'Con chọn một quả trứng quái vật. Con học xong một ngày thì trứng sẽ nở!');
}

/* ---------- avatar: thử đồ trước, thích thì đổi ---------- */
let qPrev=null, qTab='c';
function avaOwned(kind, id){ const s=shop();
  if(kind==='c') return true;
  if(kind==='o') return !id.split('|')[1] || !!s.own['o:'+id];
  if(kind==='b') return !AVA_BG[id].p || !!s.own['b:'+id];
  if(kind==='f') return !AVA_FR[id].p || !!s.own['f:'+id];
}
function avaPrice(kind, id){ if(kind==='o') return id.split('|')[1]?Q_RULE.outfit:0; if(kind==='b') return AVA_BG[id].p; if(kind==='f') return AVA_FR[id].p; return 0; }
function viewAvatar(){
  const s=shop(), a=Object.assign({}, s.ava);
  if(qPrev){ if(qPrev.k==='c'){ a.c=qPrev.id; a.o=''; } if(qPrev.k==='o'){ const [c,o]=qPrev.id.split('|'); a.c=c; a.o=o; } if(qPrev.k==='b') a.bg=qPrev.id; if(qPrev.k==='f') a.fr=qPrev.id; }
  const items={
    c:Object.keys(AVA_CHAR).map(c=>({k:'c', id:c, n:AVA_CHAR[c], img:`${Q_IMG}kids_${c}_a.webp`})),
    o:Object.keys(AVA_OUT).map(o=>({k:'o', id:a.c+'|'+o, n:AVA_OUT[o], img:o?`${Q_IMG}ava_${a.c}_${o}.webp`:`${Q_IMG}kids_${a.c}_a.webp`})),
    b:Object.keys(AVA_BG).map(b=>({k:'b', id:b, n:AVA_BG[b].n, bgimg:AVA_BG[b].img})),
    f:Object.keys(AVA_FR).map(f=>({k:'f', id:f, n:AVA_FR[f].n, fr:f}))};
  const cur=(it)=> (it.k==='c'&&s.ava.c===it.id) || (it.k==='o'&&s.ava.c+'|'+s.ava.o===it.id) || (it.k==='b'&&s.ava.bg===it.id) || (it.k==='f'&&s.ava.fr===it.id);
  const grid=items[qTab].map(it=>{ const own=avaOwned(it.k,it.id), pr=avaPrice(it.k,it.id), pv=qPrev&&qPrev.k===it.k&&qPrev.id===it.id;
    const pic=it.img?`<img src="${it.img}" alt="">`:(it.bgimg?`<span class="q-bgthumb" style="background-image:url('${it.bgimg}')"></span>`:`<span class="ava-mini big fr-${it.fr}"></span>`);
    return `<button class="q-card ${cur(it)?'on':''} ${pv?'pv':''}" data-k="${it.k}" data-id="${it.id}" type="button">${pic}<b>${esc(it.n)}</b>
      <span class="q-price ${own?'own':''}">${cur(it)?'Đang dùng':(own?(pr?'Đã có':'Miễn phí'):pr+' ⭐')}</span></button>`; }).join('');
  let act='';
  if(qPrev){ const own=avaOwned(qPrev.k,qPrev.id), pr=avaPrice(qPrev.k,qPrev.id);
    act=`<div class="q-acts"><button class="q-act" id="qAvaOk" type="button">${own?'✅<b>Dùng</b><span>đã có</span>':`🛍️<b>Đổi và dùng</b><span>${pr} ⭐</span>`}</button>
      <button class="q-act ghost" id="qAvaNo" type="button">↩️<b>Thôi</b><span>bỏ thử</span></button></div>`; }
  qFrame('🧒 Avatar của con', `<div class="q-stage ava fr-${a.fr}" style="background-image:url('${avaBg(a)}')">
      <img class="q-crit ava" src="${avaSrc(a)}" alt="">${qPrev?'<div class="q-plate"><b>Đang thử</b><span>Con thích không?</span></div>':''}${act}</div>
    <div class="q-side"><div class="q-tabs">${[['c','Nhân vật'],['o','Trang phục'],['b','Nền'],['f','Khung']].map(([k,n])=>`<button class="${qTab===k?'on':''}" data-t="${k}" type="button">${n}</button>`).join('')}</div>
      <div class="q-cards ${qTab}">${grid}</div></div>`, 'qava');
  app.querySelectorAll('.q-tabs button').forEach(b=>b.onclick=()=>{ qTab=b.dataset.t; sfx.pop(); viewAvatar(); });
  app.querySelectorAll('.q-card').forEach(b=>b.onclick=()=>{
    const k=b.dataset.k, id=b.dataset.id; sfx.pop();
    if(avaOwned(k,id) && !qPrev){ applyAva(k,id); return viewAvatar(); }
    qPrev={k,id}; viewAvatar();
  });
  const ok=document.getElementById('qAvaOk');
  if(ok) ok.onclick=()=>{ const {k,id}=qPrev;
    if(!avaOwned(k,id)){ if(!qSpend(avaPrice(k,id))) return; s.own[k+':'+id]=true; confetti(14); }
    applyAva(k,id); qPrev=null; viewAvatar(); };
  const no=document.getElementById('qAvaNo'); if(no) no.onclick=()=>{ qPrev=null; sfx.pop(); viewAvatar(); };
  qSay('ava', 'Con chọn nhân vật, trang phục, nền và khung cho ảnh đại diện của con nhé.');
}
function applyAva(k,id){ const a=shop().ava;
  if(k==='c'){ a.c=id; a.o=''; } if(k==='o'){ const [c,o]=id.split('|'); a.c=c; a.o=o; } if(k==='b') a.bg=id; if(k==='f') a.fr=id;
  qSave(); qSide(); }

/* ---------- quà thật ---------- */
function giftUsed(){ return shop().orders.filter(o=>o.kind==='gift' && o.st!=='tu_choi').length; }
function viewGifts(){
  const les=qLessons(), used=giftUsed(), open=les>=Q_RULE.giftMinLessons, w=qWallet();
  const cards=GIFTS.map(g=>`<button class="q-card gift ${w>=g.p&&open&&used<Q_RULE.giftMax?'can':''}" data-id="${g.id}" type="button">
      <img src="${Q_IMG}gift_${g.id}.webp" alt=""><b>${g.n}</b><small>Giá tham khảo ${g.vnd}</small><span class="q-price">${g.p} ⭐</span></button>`).join('');
  qFrame('🎁 Quà thật', `<div class="q-gifts"><div class="q-cond">
      <span class="${open?'ok':''}">${open?'✅':'🔒'} Học xong ${Math.min(les,Q_RULE.giftMinLessons)}/${Q_RULE.giftMinLessons} ngày</span>
      <span class="${used<Q_RULE.giftMax?'ok':''}">🎁 Đã đổi ${used}/${Q_RULE.giftMax} món</span>
      <span>👨‍👩‍👧 Ba mẹ xác nhận · cô kiểm tra rồi trao quà</span></div>
    <div class="q-cards gifts">${cards}</div></div>`, 'qgift');
  app.querySelectorAll('.q-card').forEach(b=>b.onclick=()=>{
    const g=GIFTS.find(x=>x.id===b.dataset.id); sfx.pop();
    if(!qCanReal()) return;
    if(!open){ sfx.no(); return toast(`Con học xong ${Q_RULE.giftMinLessons} ngày thì đổi được quà thật nhé! Con đã học ${les} ngày.`); }
    if(used>=Q_RULE.giftMax){ sfx.no(); return toast(`Mỗi bạn đổi tối đa ${Q_RULE.giftMax} món quà thật trong khoá học.`); }
    if(qWallet()<g.p) return qNoStars(g.p);
    parentGate(g.n, `${g.p} ⭐ · giá tham khảo ${g.vnd}. Mẫu thật có thể khác hình minh hoạ.`, ()=>qOrder('gift', g));
  });
  qSay('gift', 'Quà thật cần ba mẹ xác nhận. Con gọi ba mẹ cùng chọn nhé!');
}

/* ---------- học bổng ---------- */
function viewHB(){
  const les=qLessons(), zo=qZooms(), w=qWallet(), has=shop().orders.some(o=>o.kind==='hb' && o.st!=='tu_choi');
  const cards=HB.map(h=>{ const okL=les>=h.les, okZ=zo>=h.zoom, okS=w>=h.p, can=okL&&okZ&&okS&&!has;
    return `<div class="q-hb ${can?'can':''}" style="--hc:${h.c}"><img src="${Q_IMG}hocbong.webp" alt="">
      <h4>${h.n}</h4><div class="q-hb-v">${h.vnd}</div>
      <ul><li class="${okL?'ok':''}">${okL?'✅':'⬜'} Học xong ${h.les} ngày <small>(${les}/${h.les})</small></li>
        ${h.zoom?`<li class="${okZ?'ok':''}">${okZ?'✅':'⬜'} Tham gia ${h.zoom} ngày Zoom <small>(${zo}/${h.zoom})</small></li>`:''}
        <li class="${okS?'ok':''}">${okS?'✅':'⬜'} ${h.p} ⭐ trong ví <small>(${w}/${h.p})</small></li></ul>
      <div class="q-hb-bar"><i style="width:${Math.min(100,Math.round(w/h.p*100))}%"></i></div>
      <button class="btn ${can?'g':'y'}" data-id="${h.id}" type="button">${has?'Đã đổi học bổng':(can?'Đổi học bổng':'Cố lên con!')}</button></div>`; }).join('');
  qFrame('🎓 Học bổng', `<div class="q-hbwrap"><div class="q-hbs">${cards}</div>
    <p class="q-hint">Phiếu học bổng trừ vào học phí khoá Anh – Trung tại CES. Mỗi bạn đổi 1 phiếu. Không quy đổi tiền mặt. Điều kiện chi tiết, ba mẹ hỏi cô ở lớp.</p></div>`, 'qhb');
  app.querySelectorAll('.q-hb button').forEach(b=>b.onclick=()=>{
    const h=HB.find(x=>x.id===b.dataset.id); sfx.pop();
    if(!qCanReal()) return;
    if(has){ return toast('Mỗi bạn đổi được 1 phiếu học bổng. Con xem phiếu ở mục Phiếu & quy chế nhé.'); }
    if(les<h.les || zo<h.zoom){ sfx.no(); return toast(`Con cần học xong ${h.les} ngày${h.zoom?` và ${h.zoom} ngày Zoom`:''} để đổi ${h.n}.`); }
    if(qWallet()<h.p) return qNoStars(h.p);
    parentGate(h.n+' – '+h.vnd, `${h.p} ⭐. Ba mẹ đưa mã phiếu cho cô ở lớp, cô kiểm tra tiến độ học rồi xác nhận học bổng.`, ()=>qOrder('hb', h));
  });
  qSay('hb', 'Học bổng dành cho bạn chăm học. Con gọi ba mẹ cùng xem nhé!');
}

/* ---------- phiếu & quy chế ---------- */
function viewOrders(){
  const s=shop();
  const rows=s.orders.length?s.orders.map(o=>`<li class="q-ord st-${o.st}"><img src="${o.kind==='hb'?Q_IMG+'hocbong.webp':Q_IMG+'gift_'+o.id+'.webp'}" alt="">
      <span><b>${esc(o.n)}</b><small>${o.code} · ${new Date(o.at).toLocaleDateString('vi-VN')} · ${o.p} ⭐</small>${o.note?`<small>${esc(o.note)}</small>`:''}</span>
      <em>${Q_ST[o.st]||o.st}</em></li>`).join(''):'<li class="q-ord none">Con chưa có phiếu nào. Quà thật và học bổng sẽ hiện ở đây.</li>';
  qFrame('🧾 Phiếu & quy chế', `<div class="q-ords"><h4>Phiếu của con</h4><ul>${rows}</ul>
      </div>
    <div class="q-rules"><h4>Quy chế đổi sao (tóm tắt)</h4><ol>
      <li><b>Sao chỉ đến từ việc học.</b> Mỗi ngày học xong +1 ⭐; xem thêm video bài hát, truyện (tối đa 3 mỗi ngày) +1 ⭐ mỗi video.</li>
      <li><b>Sao đã kiếm không bao giờ bị trừ.</b> Chỉ sao trong ví giảm khi con đổi quà.</li>
      <li><b>Quà ảo</b> (thú cưng, quái vật, avatar) đổi ngay, không hoàn lại thành sao. Thú cưng không bao giờ ốm hay mất.</li>
      <li><b>Quà thật</b> 60–180 ⭐: mở khi con học xong 12 ngày, tối đa 2 món. <b>Học bổng</b> 120–220 ⭐: theo số ngày đã học, tối đa 1 phiếu.</li>
      <li><b>Ba mẹ xác nhận</b> ở Cổng ba mẹ; sao trừ ngay khi tạo phiếu. Ba mẹ đưa mã phiếu cho cô ở lớp, cô kiểm tra tiến độ học rồi trao quà hoặc xác nhận học bổng.</li>
      <li>Thắc mắc, ba mẹ hỏi cô ở lớp.</li></ol></div>`, 'qord');
  const r=document.getElementById('qRefresh'); if(r) r.onclick=()=>{ sfx.pop(); toast('Đang xem trạng thái…'); qSyncOrders(true); };
}

/* ===== qua-choi.js ===== */
/* =====================================================================
   PHÒNG ĐỔI QUÀ · CHƠI THẬT (chị chốt 25/11/2026, kịch bản "Phòng đổi quà mới – Cuộc thi mùa 3")
   Nạp SAU qua.js: các hàm cùng tên ở đây thay hàm cũ (viewPets, viewMons, qEarned, qLessons, monStage…).
   - Sao và số ngày CỘNG QUA MỌI CHẶNG: mỗi chặng ghi vào P._earn[chặng], P._les[chặng] (qcMark, gọi trong save()).
     Sang chặng mới, sao đã kiếm ở chặng trước vẫn trong ví; quái vật không quay về trứng.
   - Thú cưng: chạm đầu / bụng / vuốt; cho ăn kéo thả (mỗi ngày thèm 1 món); Chơi cùng = 1 trong 3 trò
     (Ném bóng · Trốn tìm · Đố từ); chơi xong có ảnh vào Album (tối đa 30 ảnh, tải về được).
   - Quái vật: trứng nứt dần (3 ngày học thì nở), cảnh nở + đặt tên; Luyện chiêu bằng giọng (1 lượt/ngày,
     chỉ đo độ to, KHÔNG ghi âm, không gửi tiếng đi đâu); Rồng trùm cuối chặng (mở từ ngày Tổng kết), 7 huy hiệu.
   - Từ vựng cho Đố từ, Luyện chiêu, Rồng trùm lấy từ bài con đã học (qua-tu.js, sinh bằng cong-cu/tao_tu_qua.js),
     không thêm chữ Trung mới.
   ===================================================================== */
const QC = { hatch: 3, chieu: 3, bossQ: 5, bossHp: 3, bossE: 5, bossDay: 3, album: 30, tkNgay: 12 };
const QC_FOOD = [['🍎', 'apple', 'an_tao'], ['🍌', 'banana', 'an_chuoi'], ['🥕', 'carrot', 'an_ca_rot'], ['🍪', 'cookie', 'an_banh_quy'], ['🍉', 'watermelon', 'an_dua_hau'], ['🥛', 'milk', 'an_sua'], ['🧀', 'cheese', 'an_pho_mai'], ['🍓', 'strawberry', 'an_dau_tay']];
/* đồ trang trí vườn: mua bằng sao, bày cố định trên vườn (x: giữa, b: đáy, h: cao, theo % khung vườn) */
const QC_DECO = [
  { id: 'hoa_huong_duong', n: 'Chậu hướng dương', p: 10, x: 64, b: 18, h: 17 },
  { id: 'nha_chim', n: 'Nhà chim', p: 15, x: 29, b: 47, h: 18 },
  { id: 'ho_nuoc', n: 'Hồ nước', p: 15, x: 17, b: 13, h: 9 },
  { id: 'cay_tao', n: 'Cây táo', p: 20, x: 10, b: 44, h: 32 },
  { id: 'den', n: 'Đèn vườn', p: 20, x: 90, b: 42, h: 30 },
  { id: 'be_cat', n: 'Hố cát', p: 25, x: 84, b: 13, h: 11 },
  { id: 'xich_du', n: 'Xích đu', p: 25, x: 21, b: 27, h: 24 },
  { id: 'cau_truot', n: 'Cầu trượt', p: 30, x: 80, b: 25, h: 23 }];
function qcDecoImg(d) { return `${Q_IMG}vuon_${d.id}.webp`; }
function qcDecoHTML() { const o = shop().deco || {};
  return QC_DECO.filter(d => o[d.id] === 1).map(d => `<img class="pc-deco" src="${qcDecoImg(d)}" alt="" draggable="false" style="left:${d.x}%;bottom:${d.b}%;height:${d.h}%">`).join(''); }
function qcFoodImg(i) { return `<img src="${Q_IMG}${QC_FOOD[i][2]}.webp" alt="${QC_FOOD[i][1]}" draggable="false">`; }
const QC_STICK = ['⭐', '🌈', '🎈', '🍭', '🌸', '🦋', '🎀', '🍀', '🌟', '🎉', '🧸', '🍦'];
const QC_SHOT = { lua: '🔥', nuoc: '💧', la: '🍃' };
const QC_TEN = { lua: ['Lửa Nhỏ', 'Bé Lửa', 'Đốm Đỏ'], nuoc: ['Giọt Nước', 'Bé Mây', 'Tí Xanh'], la: ['Mầm Lá', 'Bé Mầm', 'Lá Non'] };
const QC_HELLO_ZH = '';   // 你好 (bài Seedling ngày 1)

/* ---------- sao và số ngày qua mọi chặng ---------- */
function qcMark() {
  if (!P || typeof P !== 'object') return;
  P._earn = P._earn || {}; P._les = P._les || {};
  P._earn[CHANG] = myPoints(); P._les[CHANG] = doneCount(qGroup());
}
function qcSum(o, cur) { let n = 0; for (let k = 1; k <= CHANG_SO; k++) n += k === CHANG ? cur : (+((o || {})[k]) || 0); return n; }
function qEarned() { return qcSum(P._earn, myPoints()) + qZoomSao(); }
function qLessons() { return typeof jAll === 'function' ? jAll(qGroup()).les : qcSum(P._les, doneCount(qGroup())); }   // đếm thẳng trong P, cả 7 chặng

/* ---------- tiện ích ---------- */
const qcPick = a => a[Math.floor(Math.random() * a.length)];
function qcShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* câu tiếng Anh của thú cưng: đã thu (Gemini 3.8 Flash TTS, giọng Achernar, 26/11/2026); câu chưa thu thì dùng giọng máy */
const QC_EN_F = {"Hello!": "assets/thu-cung/pet_en_hello.mp3", "Let's play!": "assets/thu-cung/pet_en_lets_play.mp3", "apple, please!": "assets/thu-cung/pet_en_apple_please.mp3", "banana, please!": "assets/thu-cung/pet_en_banana_please.mp3", "carrot, please!": "assets/thu-cung/pet_en_carrot_please.mp3", "cookie, please!": "assets/thu-cung/pet_en_cookie_please.mp3", "watermelon, please!": "assets/thu-cung/pet_en_watermelon_please.mp3", "milk, please!": "assets/thu-cung/pet_en_milk_please.mp3", "cheese, please!": "assets/thu-cung/pet_en_cheese_please.mp3", "strawberry, please!": "assets/thu-cung/pet_en_strawberry_please.mp3", "Yummy! Thank you!": "assets/thu-cung/pet_en_yummy_thank_you.mp3", "Yummy!": "assets/thu-cung/pet_en_yummy.mp3", "Got it!": "assets/thu-cung/pet_en_got_it.mp3", "Yay!": "assets/thu-cung/pet_en_yay.mp3", "Again!": "assets/thu-cung/pet_en_again.mp3", "Where am I?": "assets/thu-cung/pet_en_where_am_i.mp3", "Boo!": "assets/thu-cung/pet_en_boo.mp3", "Not here!": "assets/thu-cung/pet_en_not_here.mp3", "I am here!": "assets/thu-cung/pet_en_i_am_here.mp3", "Cheese!": "assets/thu-cung/pet_en_cheese.mp3"};
function qcEn(t) {
  const f = QC_EN_F[t]; if (f) { voicePlay(f); return; }
  try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = 0.95; u.pitch = 1.5; speechSynthesis.speak(u); } catch (e) {}
}
function qcBubble(host, txt, ms) {
  if (!host) return; let b = host.querySelector('.pc-bub');
  if (!b) { b = document.createElement('div'); b.className = 'pc-bub'; host.appendChild(b); }
  b.textContent = txt; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), ms || 2400);
}
function qcFx(el, cls, ms) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms || 900); }
function qcTone(seq) { try { tone(seq); } catch (e) {} }
const qcSfx = { knock: () => qcTone([[420, .06, 'square'], [380, .08, 'square']]), boom: () => qcTone([[180, .12, 'sawtooth'], [120, .25, 'sawtooth']]),
  zap: () => qcTone([[880, .05, 'square'], [1320, .05, 'square'], [1760, .1, 'square']]), giggle: () => qcTone([[880, .06, 'sine'], [990, .06, 'sine'], [880, .06, 'sine'], [1100, .1, 'sine']]),
  munch: () => qcTone([[300, .05, 'square'], [260, .05, 'square'], [300, .05, 'square']]) };

/* ---------- từ vựng con đã học (qua-tu.js tải khi cần) ---------- */




function qcQuiz(pool, n) {   // n câu, mỗi câu 3 thẻ khác nhau
  const qs = [], targets = qcShuffle(pool).slice(0, n);
  targets.forEach((t, i) => { const opts = qcShuffle([t].concat(qcShuffle(pool.filter(x => x.en !== t.en && x.img !== t.img)).slice(0, 2))); qs.push({ t, opts, zh: i % 2 === 1 && !!t.az }); });
  return qs;
}
function qcSay(q, done) { voicePlay(q.zh ? q.t.az : q.t.ae, { onend: done, onerr: done }); }
function qcWord(c) { return `<b>${esc(c.en)}</b>${c.zh ? ` · <span lang="zh">${esc(c.zh)}</span> <small>${esc(c.py)}</small>` : ''}`; }

/* =====================================================================
   THÚ CƯNG
   ===================================================================== */
function qcMood(p) {
  if (qDaysSince(p.last) >= 2) return '🥺 Bạn ấy nhớ con!';
  const h = new Date().getHours();
  if (h >= 21 || h < 6) return '😴 Bạn ấy buồn ngủ';
  if (p.fd !== qToday()) return '🤤 Bạn ấy đói bụng';
  return '😊 Bạn ấy đang vui';
}
function qcMoodK(p) { if (qDaysSince(p.last) >= 2) return 'nho'; const h = new Date().getHours(); if (h >= 21 || h < 6) return 'ngu'; return p.fd !== qToday() ? 'doi' : 'vui'; }
function qcPose(p) {   // bạn ấy trưởng thành thì đổi dáng theo tâm trạng
  if (petStage(p) !== 3) return petImg(p);
  const k = qcMoodK(p); return k === 'vui' ? petImg(p) : `${Q_IMG}pet_${p.sp}_${k === 'ngu' ? 'ngu' : 'doi'}.webp`;
}
function qcJoy(p, img, ms) { if (!img || petStage(p) !== 3) return; img.src = `${Q_IMG}pet_${p.sp}_vui.webp`; if (ms) setTimeout(() => { if (document.body.contains(img)) img.src = qcPose(p); }, ms); }
function qcCrave(p) { if (!p.th || p.th.d !== qToday()) p.th = { d: qToday(), f: Math.floor(Math.random() * QC_FOOD.length) }; return p.th.f; }
function qcCareLeft(p) { return Q_RULE.careDay - (p.d === qToday() ? p.n : 0); }
function qcCanCare(p, cost) {
  if (qcCareLeft(p) <= 0) { sfx.no(); toast('Bạn ấy đã chơi đủ hôm nay rồi. Ngày mai con quay lại nhé!'); hdSay('Bạn ấy đã chơi đủ hôm nay rồi. Ngày mai con quay lại nhé!'); return false; }
  if (qWallet() < cost) { qNoStars(cost); return false; }
  return true;
}
function qcGrow(p, add) {   // ghi một lần chăm; trả true nếu bạn ấy vừa lớn lên
  if (p.d !== qToday()) { p.d = qToday(); p.n = 0; }
  const before = petStage(p); p.g += add; p.n++; p.last = qToday(); qSave();
  return petStage(p) > before;
}
let qcIdle = 0;
function viewPets() {
  clearTimeout(qcIdle);
  const s = shop(); const sel = Math.min(s.petSel || 0, Math.max(0, s.pets.length - 1)); const p = s.pets[sel];
  s.album = s.album || [];
  const list = Object.keys(PET_SP).map(sp => { const k = s.pets.findIndex(x => x.sp === sp), own = k >= 0, x = s.pets[k];
    const price = s.pets.length ? Q_RULE.petAdopt : 0;
    return `<button class="q-card ${own && k === sel ? 'on' : ''}" data-sp="${sp}" data-k="${k}" type="button">
      <img src="${own ? petImg(x) : Q_IMG + 'pet_' + sp + '_1.webp'}" alt=""><b>${PET_SP[sp].n}</b>
      <span class="q-price ${own ? 'own' : ''}">${own ? petStageName(x) : (price ? price + ' ⭐' : 'Miễn phí')}</span></button>`; }).join('');
  let stage;
  if (p) {
    const st = petStage(p), nxt = Q_RULE.petG[st - 1], prev = st === 1 ? 0 : Q_RULE.petG[st - 2], left = qcCareLeft(p);
    stage = `<div class="q-stage pc-stage" id="pcStage" style="background-image:url('${Q_IMG}bg_vuon.webp')">${qcDecoHTML()}
      <div class="q-plate"><b>${PET_SP[p.sp].n}</b><span>${petStageName(p)}</span></div>
      <div class="q-meters"><div class="q-meter"><small>Lớn lên</small><i><u style="width:${st === 3 ? 100 : Math.round((p.g - prev) / (nxt - prev) * 100)}%"></u></i></div>
        <div class="q-mood">${qcMood(p)}</div></div>
      <div class="pc-pet s${st} m-${qcMoodK(p)}" id="pcPet"><img src="${qcPose(p)}" alt="${PET_SP[p.sp].n}" draggable="false"></div>
      <div class="q-acts"><button class="q-act" id="qFeed" type="button">🍖<b>Cho ăn</b><span>${Q_RULE.feed} ⭐</span></button>
        <button class="q-act" id="qPlay" type="button">🎾<b>Chơi cùng</b><span>${Q_RULE.play} ⭐</span></button></div>
      <button class="pc-album" id="pcAlbum" type="button">📷 Album <b>${s.album.length}</b></button>
      <div class="q-care">Hôm nay còn ${Math.max(0, left)}/${Q_RULE.careDay} lượt chăm</div></div>`;
  } else {
    stage = `<div class="q-stage empty" style="background-image:url('${Q_IMG}bg_vuon.webp')">${qcDecoHTML()}<div class="q-empty">🐾 Con chọn một bạn bên phải để nhận nuôi nhé!<br><small>Bạn đầu tiên được tặng miễn phí.</small></div></div>`;
  }
  const dO = s.deco || {}, decos = QC_DECO.map(d => { const own = d.id in dO;
    return `<button class="pc-dcard ${dO[d.id] === 1 ? 'on' : ''}" data-d="${d.id}" type="button"><img src="${qcDecoImg(d)}" alt=""><b>${d.n}</b><span>${own ? (dO[d.id] === 1 ? '✓ Đang bày' : 'Đã cất') : d.p + ' ⭐'}</span></button>`; }).join('');
  qFrame('🐶 Nuôi thú cưng', `${stage}<div class="q-side"><h4>Các bạn thú cưng</h4><div class="q-cards">${list}</div>
    <h4>🌻 Trang trí vườn <small>Chạm để mua, chạm lần nữa để cất hoặc bày lại</small></h4><div class="pc-decos">${decos}</div>
    <p class="q-hint">Chạm, vuốt bạn ấy: miễn phí. Cho ăn ${Q_RULE.feed} ⭐ (+1, đúng món bạn ấy thèm +2). Chơi cùng ${Q_RULE.play} ⭐ (+2, mỗi lần một trò, có ảnh vào Album). Đủ ${Q_RULE.petG[0]} điểm bạn ấy lớn, đủ ${Q_RULE.petG[1]} điểm bạn ấy trưởng thành. Mỗi ngày chăm tối đa ${Q_RULE.careDay} lần.</p></div>`, 'qpet');
  app.querySelectorAll('.q-card').forEach(b => b.onclick = () => {
    const sp = b.dataset.sp, k = +b.dataset.k;
    if (k >= 0) { s.petSel = k; qSave(); sfx.pop(); return viewPets(); }
    const price = s.pets.length ? Q_RULE.petAdopt : 0;
    if (price && !qSpend(price)) return;
    s.pets.push({ sp, g: 0, d: '', n: 0, last: qToday() }); s.petSel = s.pets.length - 1; qSave(); sfx.win(); confetti(16);
    toast(`Con đã nhận nuôi ${PET_SP[sp].n}! 🎉`); viewPets(); hdSay('Con chạm vào bạn ấy, cho bạn ấy ăn hoặc chơi cùng bạn ấy nhé.');
  });
  app.querySelectorAll('.pc-dcard').forEach(b => b.onclick = () => {
    const d = QC_DECO.find(x => x.id === b.dataset.d), o = s.deco = s.deco || {};
    if (!(d.id in o)) { if (!qSpend(d.p)) return; o[d.id] = 1; qSave(); confetti(12); toast(`Con đã mua ${d.n} cho vườn! 🎉`); qcEn('Yay!'); }
    else { o[d.id] = o[d.id] === 1 ? 0 : 1; qSave(); sfx.pop(); }
    viewPets();
  });
  if (!p) { qSay('pet', 'Con chọn một bạn thú cưng để nhận nuôi nhé. Bạn đầu tiên được tặng miễn phí!'); return; }
  qcTouch(p);
  document.getElementById('qFeed').onclick = () => { if (qcCanCare(p, Q_RULE.feed)) qcFeed(p); };
  document.getElementById('qPlay').onclick = () => { if (qcCanCare(p, Q_RULE.play)) qcPlay(p); };
  document.getElementById('pcAlbum').onclick = () => { sfx.pop(); qcAlbum(); };
  qSay('pet', 'Con chạm vào bạn ấy, cho bạn ấy ăn hoặc chơi cùng bạn ấy nhé.');
}

/* chạm đầu · chạm bụng · vuốt; 20 giây không chạm thì bạn ấy gọi con */
function qcTouch(p) {
  const box = document.getElementById('pcPet'), stage = document.getElementById('pcStage'); if (!box) return;
  const img = box.querySelector('img');
  let down = null, dist = 0, hiN = 0;
  let called = false;   // gọi con một lần mỗi lần vào trang, không gọi mãi
  const idle = () => { clearTimeout(qcIdle); if (called) return; qcIdle = setTimeout(() => { if (!document.body.contains(box) || document.getElementById('pcStage').classList.contains('playing')) return;
    called = true; qcFx(img, 'r-wave', 1200); qcBubble(stage, 'Chơi với tớ đi! 🎾'); qcEn("Let's play!"); }, 20000); };
  box.onpointerdown = e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX }; dist = 0; try { box.setPointerCapture(e.pointerId); } catch (er) {} };
  box.onpointermove = e => { if (!down) return; dist += Math.abs(e.clientX - down.lx); down.lx = e.clientX;
    if (dist > 90 && !box.classList.contains('stroking')) { box.classList.add('stroking'); qcFx(img, 'r-stroke', 1600); qcBubble(stage, 'Thích quá… 💤'); qFloat(box, '💤'); } };
  box.onpointerup = e => {
    if (!down) return; const r = box.getBoundingClientRect(), y = (down.y - r.top) / r.height; down = null; idle();
    if (box.classList.contains('stroking')) { setTimeout(() => box.classList.remove('stroking'), 1600); return; }
    if (y < 0.45) {   // đầu
      qcFx(img, 'r-head', 900); qcJoy(p, img, 1600); qFloat(box, '💖'); sfx.ok();
      hiN++; if (false) { qcBubble(stage, '你好! 👋'); voicePlay(QC_HELLO_ZH); } else { qcBubble(stage, 'Hello! 👋'); qcEn('Hello!'); }
    } else {          // bụng
      qcFx(img, 'r-belly', 1000); qFloat(box, '😆'); qcSfx.giggle(); qcBubble(stage, 'Hi hi, nhột quá!');
    }
  };
  box.onpointercancel = () => { down = null; };
  idle();
}

/* cho ăn: kéo món vào miệng bạn ấy (hoặc chạm món) */
function qcFeed(p) {
  const stage = document.getElementById('pcStage'), box = document.getElementById('pcPet'); if (!stage) return;
  const want = qcCrave(p), opts = qcShuffle([want].concat(qcShuffle(QC_FOOD.map((_, i) => i).filter(i => i !== want)).slice(0, 2)));
  stage.classList.add('feeding');
  const tray = document.createElement('div'); tray.className = 'pc-tray';
  tray.innerHTML = `<span class="pc-tray-t"><span class="pc-want">${qcFoodImg(want)}</span>Bạn ấy thèm món này. Kéo món vào bạn ấy nhé!</span>${opts.map(i => `<button class="pc-food" type="button" data-i="${i}" aria-label="${QC_FOOD[i][1]}">${qcFoodImg(i)}</button>`).join('')}<button class="pc-x" type="button" aria-label="Thôi">✕</button>`;
  stage.appendChild(tray);
  qcBubble(stage, `Tớ thèm ${QC_FOOD[want][0]} quá!`, 4000); qcEn(QC_FOOD[want][1] + ', please!');
  const close = () => { tray.remove(); stage.classList.remove('feeding'); };
  tray.querySelector('.pc-x').onclick = () => { sfx.pop(); close(); };
  const eat = i => {
    if (!qSpend(Q_RULE.feed)) { close(); return; }
    close(); p.fd = qToday();
    const good = i === want, img = box.querySelector('img');
    qcSfx.munch(); qcFx(img, 'r-munch', 1200); qcJoy(p, img); qFloat(box, good ? '😋 +2' : '😋 +1');
    qcBubble(stage, good ? 'Đúng món tớ thèm! Ngon quá! 💖' : 'Ngon quá!'); qcEn(good ? 'Yummy! Thank you!' : 'Yummy!');
    const up = qcGrow(p, good ? 2 : 1);
    setTimeout(() => { if (up) qcGrewUp(); else viewPets(); }, 1500);
  };
  tray.querySelectorAll('.pc-food').forEach(f => {
    let sx = 0, sy = 0, moved = false, ghost = null;
    f.onpointerdown = e => { e.preventDefault(); sx = e.clientX; sy = e.clientY; moved = false; try { f.setPointerCapture(e.pointerId); } catch (er) {} };
    f.onpointermove = e => { if (!sx && !sy) return; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; ghost = document.createElement('span'); ghost.className = 'pc-ghost'; ghost.innerHTML = f.innerHTML; document.body.appendChild(ghost); f.style.opacity = .3; }
      if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; } };
    f.onpointerup = e => { const i = +f.dataset.i; sx = sy = 0;
      if (ghost) { ghost.remove(); ghost = null; f.style.opacity = '';
        const r = box.getBoundingClientRect(); if (e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20) eat(i); else { sfx.pop(); qcBubble(stage, 'Đưa gần tớ hơn nữa nhé!'); }
      } else eat(i); };
  });
}
function qcGrewUp() { sfx.win(); confetti(30); hdSay('Hoan hô! Bạn ấy lớn lên rồi!'); viewPets(); }

/* chơi cùng: 3 trò, không lặp lại trò vừa chơi */
function qcPlay(p) {
  if (!qSpend(Q_RULE.play)) return;
  const s = shop(), games = ['bong', 'tron', 'do'].filter(g => g !== s.lastGame), g = qcPick(games);
  s.lastGame = g; const up = qcGrow(p, 2);
  const stage = document.getElementById('pcStage'); clearTimeout(qcIdle); stage.classList.add('playing');
  const layer = document.createElement('div'); layer.className = 'pc-game'; stage.appendChild(layer);
  const end = (extra, title) => { qcPhoto(p, extra, title, () => { if (up) qcGrewUp(); else viewPets(); }); };
  if (g === 'bong') qcGameBall(p, layer, end); else if (g === 'tron') qcGameHide(p, layer, end); else qcTu(() => qcGameQuiz(p, layer, end));
}
function qcGameHead(layer, t, sub) { layer.insertAdjacentHTML('afterbegin', `<div class="pc-ghead"><b>${t}</b><small>${sub}</small></div>`); }

/* Trò 1 · Ném bóng: chạm chỗ muốn ném, bạn ấy chạy theo bắt (3 lần) */
function qcGameBall(p, layer, end) {
  qcGameHead(layer, '🎾 Ném bóng', 'Chạm vào chỗ con muốn ném bóng');
  layer.insertAdjacentHTML('beforeend', `<div class="pc-runner" id="pcRun"><img src="${petImg(p)}" alt=""></div><span class="pc-ball" id="pcBall"></span><div class="pc-count" id="pcCnt">0/3</div>`);
  const run = layer.querySelector('#pcRun'), ball = layer.querySelector('#pcBall'), cnt = layer.querySelector('#pcCnt');
  let n = 0, busy = false; hdSay('Con chạm vào chỗ muốn ném bóng nhé!');
  layer.onclick = e => {
    if (busy || e.target.closest('.pc-ghead')) return; busy = true;
    const R = layer.getBoundingClientRect(), x = Math.min(.9, Math.max(.1, (e.clientX - R.left) / R.width)), y = Math.min(.75, Math.max(.25, (e.clientY - R.top) / R.height));
    const bx = .08 * R.width, by = .86 * R.height, tx = x * R.width, ty = y * R.height;
    qcTone([[520, .05, 'sine'], [700, .08, 'sine']]);
    ball.animate([{ transform: `translate(${bx}px,${by}px) rotate(0)` }, { transform: `translate(${(bx + tx) / 2}px,${Math.min(by, ty) - R.height * .25}px) rotate(360deg)`, offset: .5 }, { transform: `translate(${tx}px,${ty}px) rotate(720deg)` }], { duration: 750, easing: 'ease-out', fill: 'forwards' });
    run.style.left = (x * 100) + '%'; run.classList.add('go'); if (y < .5) setTimeout(() => qcFx(run.querySelector('img'), 'r-jump', 700), 450);
    setTimeout(() => { n++; cnt.textContent = n + '/3'; run.classList.remove('go'); qFloat(run, '💖'); sfx.ok(); qcEn(qcPick(['Got it!', 'Yay!', 'Again!']));
      ball.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
      setTimeout(() => { ball.animate([{ transform: `translate(${bx}px,${by}px)`, opacity: 1 }], { duration: 1, fill: 'forwards' }); busy = false;
        if (n >= 3) { layer.onclick = null; confetti(14); setTimeout(() => end(0, 'Ném bóng'), 600); } }, 450); }, 800);
  };
  ball.animate([{ transform: `translate(${.08 * layer.clientWidth}px,${.86 * layer.clientHeight}px)` }], { duration: 1, fill: 'forwards' });
}

/* Trò 2 · Trốn tìm: bạn ấy trốn sau 1 trong 3 bụi cây (2 lượt) */
function qcGameHide(p, layer, end) {
  qcGameHead(layer, '🌳 Trốn tìm', 'Bạn ấy trốn sau bụi cây nào? Bụi cây nào rung là có bạn ấy đấy!');
  layer.insertAdjacentHTML('beforeend', [0, 1, 2].map(i => `<button class="pc-bush" type="button" data-i="${i}" style="left:${18 + i * 32}%"><img class="pc-hid" src="${petImg(p)}" alt=""><img class="pc-leaf" src="${Q_IMG}bui_cay.webp" alt="" draggable="false"></button>`).join('') + '<div class="pc-count" id="pcCnt">Lượt 1/2</div>');
  const bushes = [...layer.querySelectorAll('.pc-bush')], cnt = layer.querySelector('#pcCnt');
  let round = 0, at = 0, tries = 0, tick = 0;
  const start = () => { at = Math.floor(Math.random() * 3); tries = 0; bushes.forEach(b => b.classList.remove('found', 'no'));
    cnt.textContent = 'Lượt ' + (round + 1) + '/2'; qcEn('Where am I?');
    clearInterval(tick); tick = setInterval(() => { if (!document.body.contains(layer)) return clearInterval(tick);
      const k = Math.random() < .7 ? at : Math.floor(Math.random() * 3); qcFx(bushes[k].querySelector('.pc-leaf'), 'rustle', 700); }, 1400); };
  bushes.forEach(b => b.onclick = () => {
    const i = +b.dataset.i; if (b.classList.contains('found')) return;
    if (i === at) { clearInterval(tick); b.classList.add('found'); sfx.win(); qcEn('Boo!'); qFloat(b, '🎉');
      setTimeout(() => { round++; if (round >= 2) end(0, 'Trốn tìm'); else start(); }, 1400); }
    else { tries++; qcFx(b, 'no', 500); sfx.no(); qcEn(tries >= 2 ? 'I am here!' : 'Not here!'); if (tries >= 2) qcFx(bushes[at].querySelector('.pc-leaf'), 'rustle', 900); }
  });
  start();
}

/* Trò 3 · Đố từ: nghe từ đã học, chạm đúng tranh (3 câu) */
function qcGameQuiz(p, layer, end) {
  const pool = qcPool(); if (pool.length < 3) return qcGameBall(p, layer, end);
  const qs = qcQuiz(pool, 3); let k = 0, perfect = true, miss = false;
  qcGameHead(layer, '🃏 Đố từ', 'Nghe bạn ấy đố rồi chạm đúng tranh');
  layer.insertAdjacentHTML('beforeend', `<div class="pc-quiz"><div class="pc-qtop"><img class="pc-qpet" src="${petImg(p)}" alt=""><button class="pc-say" type="button">🔊 Nghe lại</button><span class="pc-count">1/3</span></div><div class="pc-opts"></div><div class="pc-ans"></div></div>`);
  const opts = layer.querySelector('.pc-opts'), ans = layer.querySelector('.pc-ans'), pet = layer.querySelector('.pc-qpet'), cnt = layer.querySelector('.pc-count');
  const show = () => { const q = qs[k]; miss = false; ans.innerHTML = ''; cnt.textContent = (k + 1) + '/3';
    opts.innerHTML = q.opts.map((c, i) => `<button class="pc-opt" type="button" data-i="${i}"><img src="${esc(c.img)}" alt=""></button>`).join('');
    qcSay(q);
    opts.querySelectorAll('.pc-opt').forEach(b => b.onclick = () => { const c = q.opts[+b.dataset.i];
      if (c.en === q.t.en) { sfx.ok(); b.classList.add('ok'); qcFx(pet, 'r-jump', 700); ans.innerHTML = qcWord(c); opts.querySelectorAll('.pc-opt').forEach(x => x.onclick = null);
        setTimeout(() => { k++; if (k < qs.length) show(); else { const bonus = perfect ? 1 : 0; if (bonus) { confetti(20); toast('Đúng cả 3 câu! Con được thêm 1 sticker 🌟'); } setTimeout(() => end(bonus, 'Đố từ'), 700); } }, 1300); }
      else { sfx.no(); perfect = false; miss = true; qcFx(b, 'no', 500); b.disabled = true; setTimeout(() => qcSay(q), 500); } }); };
  layer.querySelector('.pc-say').onclick = () => qcSay(qs[k]);
  show();
}

/* ảnh kỷ niệm sau mỗi lượt chơi → Album */
function qcPhoto(p, extra, title, after) {
  const s = shop(); s.album = s.album || [];
  const k = qcShuffle(QC_STICK).slice(0, 2 + (extra || 0));
  const ph = { t: Date.now(), sp: p.sp, st: petStage(p), a: Object.assign({}, s.ava), k, g: title, e: { 'Ném bóng': '🎾', 'Trốn tìm': '🌳', 'Đố từ': '🃏' }[title] || '📷' };
  s.album.unshift(ph); s.album = s.album.slice(0, QC.album); qSave();
  const ov = document.createElement('div'); ov.className = 'overlay pp pc-ph-ov';
  ov.innerHTML = `<div class="modal pc-ph-box" role="dialog" aria-label="Ảnh kỷ niệm"><h3>📷 Ảnh kỷ niệm: ${esc(title)}</h3>${qcPhotoHTML(ph)}
    <p>Ảnh đã vào Album của con.</p><div class="row"><button class="btn y" type="button" id="pcDl">👨‍👩‍👧 Ba mẹ tải ảnh</button><button class="btn g" type="button" id="pcOk">Xong 👍</button></div></div>`;
  document.body.appendChild(ov); sfx.win(); qcEn('Cheese!');
  const close = () => { ov.remove(); after && after(); };
  ov.querySelector('#pcOk').onclick = close; ov.querySelector('#pcDl').onclick = () => qcDownload(ph);
}
function qcPhotoHTML(ph) {
  return `<div class="pc-photo" style="background-image:url('${Q_IMG}bg_vuon.webp')">
    <img class="pc-ph-pet s${ph.st}" src="${Q_IMG}pet_${ph.sp}_${ph.st}.webp" alt=""><img class="pc-ph-ava" src="${avaSrc(ph.a)}" alt="">
    ${ph.k.map((x, i) => `<span class="pc-ph-st st${i}">${x}</span>`).join('')}${ph.e ? `<span class="pc-ph-prop">${ph.e}</span>` : ''}<span class="pc-ph-date">${new Date(ph.t).toLocaleDateString('vi-VN')}</span></div>`;
}
function qcAlbum() {
  const s = shop(), A = s.album || [];
  const ov = document.createElement('div'); ov.className = 'overlay pp pc-ph-ov';
  ov.innerHTML = `<div class="modal pc-al-box" role="dialog" aria-label="Album ảnh"><button class="pp-x" aria-label="Đóng">✕</button><h3>📷 Album của con (${A.length}/${QC.album})</h3>
    ${A.length ? `<div class="pc-al">${A.map((ph, i) => `<button class="pc-al-it" type="button" data-i="${i}">${qcPhotoHTML(ph)}<small>${esc(ph.g || '')}</small></button>`).join('')}</div><p class="q-hint">Chạm vào ảnh để xem to. Ba mẹ tải ảnh về để gửi cô nhé.</p>`
      : '<p>Con chơi cùng bạn thú cưng để có ảnh kỷ niệm nhé!</p>'}</div>`;
  document.body.appendChild(ov);
  ov.querySelector('.pp-x').onclick = () => ov.remove(); ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  ov.querySelectorAll('.pc-al-it').forEach(b => b.onclick = () => { sfx.pop(); const ph = A[+b.dataset.i];
    const v = document.createElement('div'); v.className = 'overlay pp pc-ph-ov';
    v.innerHTML = `<div class="modal pc-ph-box"><button class="pp-x" aria-label="Đóng">✕</button>${qcPhotoHTML(ph)}<p>${esc(ph.g || '')} · ${new Date(ph.t).toLocaleDateString('vi-VN')}</p>
      <div class="row"><button class="btn y sm" type="button">👨‍👩‍👧 Ba mẹ tải ảnh</button></div></div>`;
    document.body.appendChild(v); v.querySelector('.pp-x').onclick = () => v.remove(); v.addEventListener('click', e => { if (e.target === v) v.remove(); });
    v.querySelector('.btn').onclick = () => qcDownload(ph); });
}
function qcDownload(ph) {
  const W = 1280, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  Promise.all([load(Q_IMG + 'bg_vuon.webp'), load(`${Q_IMG}pet_${ph.sp}_${ph.st}.webp`), load(avaSrc(ph.a))]).then(([bg, pet, ava]) => {
    if (bg) x.drawImage(bg, 0, 0, W, H);
    const put = (im, cx, h) => { if (!im) return; const w = im.width * h / im.height; x.drawImage(im, cx - w / 2, H * .95 - h, w, h); };
    put(ava, W * .34, H * .78); put(pet, W * .64, H * (.38 + ph.st * .1));
    x.font = '96px serif'; x.textAlign = 'center'; ph.k.forEach((e, i) => x.fillText(e, [W * .12, W * .88, W * .5][i % 3], [H * .2, H * .25, H * .14][i % 3]));
    x.font = 'bold 34px sans-serif'; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 6;
    const t = 'Anh – Trung – Kids · Pre B · ' + new Date(ph.t).toLocaleDateString('vi-VN'); x.strokeText(t, W / 2, H - 22); x.fillText(t, W / 2, H - 22);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'anh-ky-niem-' + ph.t + '.png'; document.body.appendChild(a); a.click(); a.remove();
    toast('Đã tải ảnh về máy 📷');
  });
}

/* =====================================================================
   QUÁI VẬT: trứng nứt 3 ngày thì nở · luyện chiêu · rồng trùm cuối chặng
   ===================================================================== */
function monSince(m) { return Math.max(0, qLessons() - m.base); }
function monEnergy(m) { const k = monSince(m); return k >= QC.hatch ? Q_RULE.perLesson * (k - QC.hatch) + (m.c || 0) : 0; }
function monStage(m) { if (monSince(m) < QC.hatch) return 0; const e = monEnergy(m); return e >= Q_RULE.monE[1] ? 3 : (e >= Q_RULE.monE[0] ? 2 : 1); }
function qcMonName(m) { return m.ten || MON_SP[m.sp].n; }
function qcBossOpen() { return TEACHER || doneCount(qGroup()) >= 12 || Date.now() >= changMoLuc(CHANG) + QC.tkNgay * 864e5; }
function qcBossWon(n) { const b = shop().boss || {}; return !!b[n]; }
function qcBossTries() { const t = (shop().bossTry || {})[CHANG]; return t && t.d === qToday() ? t.n : 0; }
function qcBossTriedToday() { return !TEACHER && qcBossTries() >= QC.bossDay; }
function viewMons() {
  const s = shop(); const sel = Math.min(s.monSel || 0, Math.max(0, s.mons.length - 1)); const m = s.mons[sel];
  const list = Object.keys(MON_SP).map(sp => { const k = s.mons.findIndex(x => x.sp === sp), own = k >= 0, x = s.mons[k];
    return `<button class="q-card ${own && k === sel ? 'on' : ''}" data-sp="${sp}" data-k="${k}" type="button" style="--mc:${MON_SP[sp].c}">
      <img src="${own ? monImg(x) : Q_IMG + 'mon_' + sp + '_0.webp'}" alt=""><b>${own ? esc(qcMonName(x)) : MON_SP[sp].n}</b>
      <span class="q-price ${own ? 'own' : ''}">${own ? monStageName(x) : Q_RULE.egg + ' ⭐'}</span></button>`; }).join('');
  const badges = Array.from({ length: CHANG_SO }, (_, i) => i + 1).map(n => `<span class="pc-badge ${qcBossWon(n) ? 'won' : ''}" title="Rồng trùm chặng ${n}">${qcBossWon(n) ? `<img src="${Q_IMG}huy_hieu_rong.webp" alt="">` : '?'}<small>C${n}</small></span>`).join('');
  let stage;
  if (m) {
    const st = monStage(m), e = monEnergy(m), cd = m.d === qToday() ? m.n : 0, since = monSince(m);
    const lo = st <= 1 ? 0 : (st === 2 ? Q_RULE.monE[0] : Q_RULE.monE[1]), hi = st <= 1 ? Q_RULE.monE[0] : Q_RULE.monE[1];
    const chieuOk = st > 0 && m.lc !== qToday(), bossShow = st > 0 && qcBossOpen() && !qcBossWon(CHANG);
    const acts = st === 0
      ? `<span></span><a class="q-act learn" href="#/hoc">📚<b>Đi học</b><span>+1 vết nứt mỗi ngày</span></a>`
      : `<button class="q-act" id="qCandy" type="button">🍬<b>Kẹo</b><span>${Q_RULE.candy} ⭐ · +${Q_RULE.candyE}</span></button>
         <button class="q-act pc-chieu" id="qChieu" type="button" ${chieuOk ? '' : 'disabled'}>🎤<b>Luyện chiêu</b><span>${chieuOk ? 'Miễn phí · 1 lượt/ngày' : 'Mai luyện tiếp'}</span></button>
         ${bossShow ? `<button class="q-act pc-boss" id="qBoss" type="button">🐉<b>Rồng trùm</b><span>Chặng ${CHANG}</span></button>` : `<a class="q-act learn" href="#/hoc">📚<b>Đi học</b><span>+${Q_RULE.perLesson} mỗi ngày</span></a>`}`;
    stage = `<div class="q-stage pc-stage" id="pcStage" style="background-image:url('${Q_IMG}bg_quai.webp')">
      <div class="q-plate" style="--pc:${MON_SP[m.sp].c}"><b>${esc(qcMonName(m))}</b><span>${monStageName(m)}${m.ten ? ' · ' + MON_SP[m.sp].n : ''}</span></div>
      <div class="q-meters">${st === 0 ? `<div class="q-mood">🥚 Còn ${QC.hatch - since} ngày học nữa trứng nở!</div>`
        : `<div class="q-meter"><small>Năng lượng ${e}</small><i><u style="width:${st === 3 ? 100 : Math.round((e - lo) / (hi - lo) * 100)}%"></u></i></div><div class="q-mood">⚡ Học xong 1 ngày +${Q_RULE.perLesson}</div>`}</div>
      <div class="pc-pet mon s${st}" id="pcPet"><img src="${monImg(m)}" alt="${esc(qcMonName(m))}" draggable="false" class="${st === 0 ? 'egg' : ''}">${st === 0 ? `<svg class="pc-crack n${Math.min(2, since)}" viewBox="0 0 100 120" aria-hidden="true"><path class="k1" d="M46 34 L52 42 L47 49 L54 57 L50 63"/><path class="k2" d="M60 66 L55 73 L62 79 L57 87 L63 94"/></svg>` : ''}</div>
      <div class="q-acts">${acts}</div>
      <div class="q-care">${st === 0 ? '👆 Chạm vào trứng xem nào!' : `Kẹo hôm nay: ${cd}/${Q_RULE.candyDay}`}</div></div>`;
  } else {
    stage = `<div class="q-stage empty" style="background-image:url('${Q_IMG}bg_quai.webp')"><div class="q-empty">🥚 Con chọn một quả trứng bên phải nhé!<br><small>Học xong ${QC.hatch} ngày là trứng nở, càng học quái vật càng lớn.</small></div></div>`;
  }
  qFrame('👾 Nuôi quái vật', `${stage}<div class="q-side"><h4>Trứng quái vật</h4><div class="q-cards">${list}</div>
    <h4 class="pc-bh">Huy hiệu Rồng trùm</h4><div class="pc-badges">${badges}</div>
    <p class="q-hint">Mỗi ngày học xong: trứng thêm 1 vết nứt (${QC.hatch} vết thì nở), quái vật +${Q_RULE.perLesson} năng lượng. Luyện chiêu mỗi ngày +1 năng lượng mỗi từ nói to. Cuối mỗi chặng đánh Rồng trùm để lấy huy hiệu, +${QC.bossE} năng lượng.</p></div>`, 'qmon');
  app.querySelectorAll('.q-card').forEach(b => b.onclick = () => {
    const sp = b.dataset.sp, k = +b.dataset.k;
    if (k >= 0) { s.monSel = k; qSave(); sfx.pop(); return viewMons(); }
    if (!qSpend(Q_RULE.egg)) return;
    s.mons.push({ sp, g: qGroup(), base: qLessons(), c: 0, d: '', n: 0 }); s.monSel = s.mons.length - 1; qSave(); confetti(12);
    toast(`Con đã nhận trứng ${MON_SP[sp].n}! 🥚`); viewMons(); hdSay('Mỗi ngày con học xong, trứng lại nứt thêm một chút.');
  });
  if (!m) { qSay('mon', 'Con chọn một quả trứng quái vật. Con học xong ba ngày thì trứng sẽ nở!'); return; }
  const st = monStage(m), stage2 = document.getElementById('pcStage'), box = document.getElementById('pcPet');
  if (st > 0 && !m.seen) { qcHatch(m); return; }
  box.onclick = () => {
    const img = box.querySelector('img');
    if (st === 0) { qcSfx.knock(); qcFx(img, 'r-knock', 700); qcBubble(stage2, `Cốc cốc! Học thêm ${QC.hatch - monSince(m)} ngày nữa là tớ ra!`); }
    else { qcFx(img, 'r-jump', 700); qFloat(box, QC_SHOT[m.sp]); qcSfx.zap(); qcBubble(stage2, qcPick(['Tớ sẵn sàng rồi! 💪', 'Mình luyện chiêu đi!', 'Rồng trùm đâu rồi?'])); }
  };
  const cb = document.getElementById('qCandy');
  if (cb) cb.onclick = () => {
    if (m.d !== qToday()) { m.d = qToday(); m.n = 0; }
    if (m.n >= Q_RULE.candyDay) { sfx.no(); toast('Hôm nay quái vật ăn đủ kẹo rồi. Con đi học để quái vật lớn thêm nhé!'); return; }
    if (!qSpend(Q_RULE.candy)) return;
    const before = monStage(m); m.c = (m.c || 0) + Q_RULE.candyE; m.n++; qSave(); qcSfx.munch(); qcFx(box.querySelector('img'), 'r-munch', 1000); qFloat(box, '⚡ +' + Q_RULE.candyE);
    if (monStage(m) > before) setTimeout(() => { sfx.win(); confetti(30); hdSay('Hoan hô! Bạn ấy lớn lên rồi!'); viewMons(); }, 900);
    else setTimeout(viewMons, 1100);
  };
  const ch = document.getElementById('qChieu'); if (ch) ch.onclick = () => qcTu(() => qcChieu(m));
  const bo = document.getElementById('qBoss'); if (bo) bo.onclick = () => {
    if (qcBossTriedToday()) { sfx.no(); toast('Hôm nay con đã đấu rồi. Mai con đánh lại Rồng trùm nhé!'); return; }
    qcTu(() => qcBoss(m)); };
  qSay('mon', 'Con chạm vào quái vật, luyện chiêu mỗi ngày, cuối chặng thì đánh Rồng trùm nhé!');
}

/* cảnh nở + đặt tên */
function qcHatch(m) {
  const ov = document.createElement('div'); ov.className = 'overlay pp pc-hatch';
  ov.innerHTML = `<div class="pc-hbox"><img class="pc-hegg" src="${Q_IMG}mon_${m.sp}_0.webp" alt=""><div class="pc-flash"></div>
    <img class="pc-hmon" src="${Q_IMG}mon_${m.sp}_1.webp" alt=""><form class="pc-hname" hidden><h3>Trứng nở rồi! 🎉</h3><label>Con chọn tên cho bạn ấy nhé</label>
    <div class="pc-names">${QC_TEN[m.sp].map(n => `<button class="pc-nm" type="button">${esc(n)}</button>`).join('')}</div>
    <input maxlength="14" value="${esc(QC_TEN[m.sp][0])}" aria-label="Tên quái vật (ba mẹ gõ tên khác nếu muốn)"><button class="btn g" type="submit">Xong 👍</button></form></div>`;
  document.body.appendChild(ov); qcSfx.knock(); setTimeout(qcSfx.knock, 500); setTimeout(qcSfx.knock, 900);
  setTimeout(() => { qcSfx.boom(); sfx.win(); confetti(40); hdSay('Ôi, trứng nở rồi!'); }, 1500);
  setTimeout(() => { const f = ov.querySelector('form'); f.hidden = false; const i = f.querySelector('input');
    f.querySelectorAll('.pc-nm').forEach(b => b.onclick = () => { sfx.pop(); i.value = b.textContent; f.querySelectorAll('.pc-nm').forEach(x => x.classList.toggle('on', x === b)); });
    f.querySelector('.pc-nm').classList.add('on');
    f.onsubmit = e => { e.preventDefault(); m.ten = String(i.value || '').trim().slice(0, 14) || MON_SP[m.sp].n; m.seen = true; qSave(); ov.remove(); viewMons(); }; }, 2600);
}

/* luyện chiêu: nghe từ, nói to vào micro (chỉ đo độ to, không ghi âm). Không có micro: bấm nút liên tục */
let qcMic = null;
async function qcMicOpen() {
  if (qcMic) return qcMic;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 512; src.connect(an); qcMic = { stream, ctx, an, buf: new Uint8Array(an.fftSize) }; return qcMic;
  } catch (e) { return null; }
}
function qcMicClose() { if (!qcMic) return; try { qcMic.stream.getTracks().forEach(t => t.stop()); qcMic.ctx.close(); } catch (e) {} qcMic = null; }
function qcLevel() { const m = qcMic; if (!m) return 0; m.an.getByteTimeDomainData(m.buf); let s = 0; for (const v of m.buf) { const d = (v - 128) / 128; s += d * d; } return Math.sqrt(s / m.buf.length); }
function qcChieu(m) {
  const pool = qcPool(); if (pool.length < 3) { toast('Con học thêm vài ngày để có từ luyện chiêu nhé!'); return; }
  const words = qcShuffle(pool).slice(0, QC.chieu); let k = 0, gained = 0, mic = null;
  const ov = document.createElement('div'); ov.className = 'overlay pp pc-chieu-ov';
  ov.innerHTML = `<div class="modal pc-ch-box" role="dialog" aria-label="Luyện chiêu"><button class="pp-x" aria-label="Đóng">✕</button>
    <h3>🎤 Luyện chiêu cùng ${esc(qcMonName(m))}</h3><div class="pc-ch-arena" style="background-image:url('${Q_IMG}bg_quai.webp')">
    <img class="pc-ch-mon" src="${monImg(m)}" alt=""><span class="pc-ch-shot"></span><div class="pc-ch-target">🎯</div></div>
    <div class="pc-ch-card"><img alt=""><div class="pc-ch-word"></div></div>
    <div class="pc-ch-meter"><i></i></div><p class="pc-ch-tip">Nghe cô đọc, rồi con nói thật to nhé!</p>
    <div class="row"><button class="btn sm" type="button" id="pcHear">🔊 Nghe lại</button><button class="btn g" type="button" id="pcTap" hidden>👊 Bấm liên tục khi con nói!</button></div>
    <span class="pc-count">1/${QC.chieu}</span></div>`;
  document.body.appendChild(ov);
  const card = ov.querySelector('.pc-ch-card img'), word = ov.querySelector('.pc-ch-word'), bar = ov.querySelector('.pc-ch-meter i'), tip = ov.querySelector('.pc-ch-tip'),
    tap = ov.querySelector('#pcTap'), cnt = ov.querySelector('.pc-count'), mon = ov.querySelector('.pc-ch-mon'), shot = ov.querySelector('.pc-ch-shot');
  let raf = 0, live = true, taps = 0, miss = 0;
  const close = () => { live = false; cancelAnimationFrame(raf); qcMicClose(); ov.remove(); viewMons(); };
  ov.querySelector('.pp-x').onclick = close;
  const hit = () => { cancelAnimationFrame(raf); tap.hidden = true; shot.textContent = QC_SHOT[m.sp]; qcSfx.zap();
    shot.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: 'translate(260%, -20%) scale(1.6)', opacity: 1, offset: .8 }, { transform: 'translate(300%, -20%) scale(2.2)', opacity: 0 }], { duration: 800 });
    qcFx(mon, 'r-jump', 700); gained++; m.c = (m.c || 0) + 1; qSave(); tip.textContent = 'Tuyệt! Chiêu thật mạnh! ⚡ +1';
    setTimeout(() => { k++; if (k < words.length) next(); else finish(); }, 1300); };
  /* Có micro: đo tiếng ồn nền 0,3 giây, rồi con nói thành tiếng khoảng 0,5 giây là trúng (không cần hét).
     Sau 6 giây chưa nghe rõ: hiện thêm nút 👊 để con vẫn chơi được. Chỉ đo to nhỏ, không ghi âm. */
  const listen = () => {
    if (!live) return; taps = 0; bar.style.width = '0%';
    if (mic) { tip.textContent = 'Con nói theo cô nào! 🎤'; const t0 = performance.now(); let floor = 0, nf = 0, voiced = 0, last = t0;
      const loop = now => { if (!live) return; const lv = qcLevel(), dt = Math.min(100, now - last); last = now;
        if (now - t0 < 300) { floor += lv; nf++; raf = requestAnimationFrame(loop); return; }
        const th = Math.max(.02, (floor / Math.max(1, nf)) * 2.5);
        if (lv > th) voiced += dt; bar.style.width = Math.min(100, voiced / 5) + '%';
        if (voiced >= 500) return hit();
        if (now - t0 > 6300) { miss++; tap.hidden = false; tip.textContent = 'Con nói lại cùng cô nhé, rồi bấm 👊 nếu micro chưa nghe thấy.'; return; }
        raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    } else { tap.hidden = false; tip.textContent = 'Con nói theo cô và bấm nút 👊 nhé!'; }
  };
  tap.onclick = () => { taps++; bar.style.width = Math.min(100, taps * 34) + '%'; sfx.pop(); if (taps >= 3) hit(); };
  const next = () => { const c = words[k], zh = k % 2 === 1 && c.az; cnt.textContent = (k + 1) + '/' + words.length;
    card.src = c.img; word.innerHTML = qcWord(c); tip.textContent = 'Nghe cô đọc nhé…'; bar.style.width = '0%';
    voicePlay(zh ? c.az : c.ae, { onend: listen, onerr: listen }); };
  ov.querySelector('#pcHear').onclick = () => { const c = words[k]; if (!c) return; cancelAnimationFrame(raf); voicePlay(k % 2 === 1 && c.az ? c.az : c.ae, { onend: listen, onerr: listen }); };
  const finish = () => { qcMicClose(); m.lc = qToday(); qSave(); sfx.win(); confetti(24);
    ov.querySelector('.modal').innerHTML = `<h3>💪 Luyện chiêu xong!</h3><img class="pc-ch-done" src="${monImg(m)}" alt=""><p>${esc(qcMonName(m))} được <b>+${gained} năng lượng</b>. Mai con luyện tiếp nhé!</p><div class="row"><button class="btn g" type="button">Xong 👍</button></div>`;
    ov.querySelector('.btn').onclick = () => { ov.remove(); viewMons(); }; };
  /* lần đầu: giải thích cho ba mẹ trước khi xin quyền micro */
  const go = () => qcMicOpen().then(x => { mic = x; if (!x) toast('Không mở được micro: con bấm nút 👊 thay cho micro nhé.'); next(); });
  if (lsGet('m3-mic-ok', false)) go();
  else { const pane = document.createElement('div'); pane.className = 'pc-mic-note';
    pane.innerHTML = `<b>👨‍👩‍👧 Gửi ba mẹ</b><p>Trò này dùng micro để nghe con nói to hay nhỏ. Web <b>không ghi âm, không lưu, không gửi tiếng</b> của con đi đâu. Trình duyệt sẽ hỏi quyền micro: ba mẹ bấm <b>Cho phép</b>. Không cho phép thì con bấm nút 👊 thay micro.</p><button class="btn g" type="button">Đã hiểu, bắt đầu 🎤</button>`;
    ov.querySelector('.modal').appendChild(pane);
    pane.querySelector('button').onclick = () => { lsSet('m3-mic-ok', true); pane.remove(); go(); }; }
}

/* Rồng trùm cuối chặng: 5 câu ôn chặng; đúng thì quái vật tung chiêu, sai 3 lần thì rồng thắng (mai đánh lại) */
function qcBoss(m) {
  const pool = qcStagePool(); if (pool.length < 3) { toast('Chặng này chưa có đủ từ để đấu. Con học thêm nhé!'); return; }
  const qs = qcQuiz(pool, QC.bossQ); let k = 0, rong = QC.bossQ, mine = QC.bossHp;
  const ov = document.createElement('div'); ov.className = 'overlay pp pc-boss-ov';
  ov.innerHTML = `<div class="modal pc-bo-box" role="dialog" aria-label="Rồng trùm"><button class="pp-x" aria-label="Đóng">✕</button>
    <h3>🐉 Rồng trùm chặng ${CHANG}</h3><div class="pc-bo-arena" style="background-image:url('${Q_IMG}bg_quai.webp')">
      <div class="pc-bo-side me"><div class="pc-hp"><i style="width:100%"></i></div><img class="pc-bo-mon" src="${monImg(m)}" alt=""><b>${esc(qcMonName(m))}</b></div>
      <span class="pc-ch-shot"></span><span class="pc-bo-fire">🔥</span>
      <div class="pc-bo-side rong"><div class="pc-hp red"><i style="width:100%"></i></div><img class="pc-bo-rong" src="${Q_IMG}zoom_rong_gian.webp" alt="Rồng trùm"><b>Rồng trùm</b></div></div>
    <div class="pc-qtop"><button class="pc-say" type="button">🔊 Nghe lại</button><span class="pc-count">Câu 1</span></div><div class="pc-opts"></div><div class="pc-ans"></div></div>`;
  document.body.appendChild(ov);
  const box = ov.querySelector('.modal'), opts = ov.querySelector('.pc-opts'), ans = ov.querySelector('.pc-ans'), cnt = ov.querySelector('.pc-count'),
    rImg = ov.querySelector('.pc-bo-rong'), mImg = ov.querySelector('.pc-bo-mon'), shot = ov.querySelector('.pc-ch-shot'), fire = ov.querySelector('.pc-bo-fire'),
    hpR = ov.querySelector('.rong .pc-hp i'), hpM = ov.querySelector('.me .pc-hp i');
  ov.querySelector('.pp-x').onclick = () => { ov.remove(); viewMons(); };
  hdSay('Con nghe rồi chạm đúng tranh để quái vật tung chiêu nhé!');
  const s = shop(); s.bossTry = s.bossTry || {};
  const show = () => { const q = qs[k % qs.length]; ans.innerHTML = ''; cnt.textContent = 'Câu ' + (k + 1);
    opts.innerHTML = q.opts.map((c, i) => `<button class="pc-opt" type="button" data-i="${i}"><img src="${esc(c.img)}" alt=""></button>`).join('');
    setTimeout(() => qcSay(q), 400);
    opts.querySelectorAll('.pc-opt').forEach(b => b.onclick = () => { const c = q.opts[+b.dataset.i]; opts.querySelectorAll('.pc-opt').forEach(x => x.onclick = null);
      if (c.en === q.t.en) { b.classList.add('ok'); ans.innerHTML = qcWord(c); shot.textContent = QC_SHOT[m.sp]; qcSfx.zap(); qcFx(mImg, 'r-jump', 700);
        shot.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: 'translate(420%,0) scale(1.8)', opacity: 1, offset: .85 }, { transform: 'translate(470%,0) scale(2.4)', opacity: 0 }], { duration: 750 });
        setTimeout(() => { rong--; hpR.style.width = (rong / QC.bossQ * 100) + '%'; rImg.src = Q_IMG + 'zoom_rong_choang.webp'; qcFx(rImg, 'r-hit', 600); qcSfx.boom();
          setTimeout(() => { rImg.src = Q_IMG + 'zoom_rong_gian.webp'; k++; rong <= 0 ? win() : show(); }, 1100); }, 650); }
      else { b.classList.add('no'); sfx.no(); qcFx(rImg, 'r-roar', 700);
        const okB = opts.querySelectorAll('.pc-opt')[q.opts.findIndex(x => x.en === q.t.en)]; if (okB) okB.classList.add('hint'); ans.innerHTML = qcWord(q.t); setTimeout(() => qcSay(q), 700);
        fire.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: 'translate(-420%,0) scale(1.8)', opacity: 1, offset: .85 }, { transform: 'translate(-470%,0) scale(2.4)', opacity: 0 }], { duration: 750 });
        setTimeout(() => { mine--; hpM.style.width = (mine / QC.bossHp * 100) + '%'; qcFx(mImg, 'r-hit', 600);
          setTimeout(() => { k++; mine <= 0 ? lose() : show(); }, 1800); }, 650); } }); };
  ov.querySelector('.pc-say').onclick = () => qcSay(qs[k % qs.length]);
  const win = () => { s.boss = s.boss || {}; s.boss[CHANG] = Date.now(); m.c = (m.c || 0) + QC.bossE; qSave(); sfx.win(); confetti(50); hdSay('Hoan hô! Con đã hạ Rồng trùm!');
    box.innerHTML = `<h3>🏆 Con đã hạ Rồng trùm chặng ${CHANG}!</h3><div class="pc-bo-end"><img src="${Q_IMG}zoom_rong_choang.webp" alt=""><span class="pc-badge won big"><img src="${Q_IMG}huy_hieu_rong.webp" alt=""><small>C${CHANG}</small></span><img src="${monImg(m)}" alt=""></div>
      <p>Con nhận <b>huy hiệu chặng ${CHANG}</b>, ${esc(qcMonName(m))} được <b>+${QC.bossE} năng lượng</b>.</p><div class="row"><button class="btn g" type="button">Tuyệt vời! 🎉</button></div>`;
    box.querySelector('.btn').onclick = () => { ov.remove(); viewMons(); }; };
  const lose = () => {
    if (!TEACHER) { const n = qcBossTries() + 1; s.bossTry[CHANG] = { d: qToday(), n }; qSave(); }
    const left = TEACHER ? 1 : QC.bossDay - qcBossTries();
    hdSay(left > 0 ? 'Rồng trùm khoẻ quá! Con nghe lại các từ rồi đánh lại nhé.' : 'Rồng trùm khoẻ quá! Con ôn bài rồi mai đánh lại nhé.');
    const on = qs.map(q => q.t);
    box.innerHTML = `<h3>😤 Rồng trùm khoẻ quá!</h3><p>Con nghe lại các từ này nhé:</p>
      <div class="pc-review">${on.map((c, i) => `<button class="pc-rv" type="button" data-i="${i}"><img src="${esc(c.img)}" alt=""><span>🔊 ${esc(c.en)}</span></button>`).join('')}</div>
      <p>${left > 0 ? `Con còn <b>${left} lượt</b> đánh hôm nay. Con làm được mà!` : `Hôm nay con đã đánh ${QC.bossDay} lượt. <b>Mai</b> con đánh lại nhé!`}</p>
      <div class="row">${left > 0 ? '<button class="btn g" type="button" id="pcAgain">⚔️ Đánh lại ngay</button>' : ''}<button class="btn y" type="button" id="pcLater">Để sau 👍</button></div>`;
    box.querySelectorAll('.pc-rv').forEach(b => b.onclick = () => { const c = on[+b.dataset.i]; voicePlay(c.ae); });
    box.querySelector('#pcLater').onclick = () => { ov.remove(); viewMons(); };
    const ag = box.querySelector('#pcAgain'); if (ag) ag.onclick = () => { ov.remove(); qcBoss(m); }; };
  show();
}


/* ===== BỘ TỪ PRE B (thay qua-tu.js): từ có hình thật và giọng thật của các tuần đã dựng xong ===== */
const PBQ_UNITS = ['O', 'U1', 'U2'];
let PBQ_CARDS = null;
function qcTu(cb) {
  const need = PBQ_UNITS.filter(u => !(window.PBD && PBD.units && PBD.units[u]));
  const done = () => {
    PBQ_CARDS = [];
    PBQ_UNITS.forEach(u => { const d = window.PBD && PBD.units && PBD.units[u]; if (!d) return;
      (d.words || []).forEach(w => { if (!w.act || !w.snd) return;
        PBQ_CARDS.push({ u, en: w.w, zh: '', py: '', img: PB.mediaUrl(w.act), ae: PB.mediaUrl(w.snd), az: '' }); }); });
    cb();
  };
  if (!need.length) return done();
  let left = need.length, bad = false;
  need.forEach(u => { const s = document.createElement('script'); s.src = R_ + 'data/' + u.toLowerCase() + '.js';
    s.onload = () => { if (--left === 0 && !bad) done(); };
    s.onerror = () => { if (!bad) { bad = true; sfx.no(); toast('Chưa tải được từ vựng. Con thử lại nhé!'); } };
    document.head.appendChild(s); });
}
function pbqLearned(u) { return !!(u && (Object.keys(lsGet('pb_done_' + u, {})).length || (window.PB && PB.unit && PB.unit.unit === u))); }
function pbqPool() {
  const all = PBQ_CARDS || [], seen = {};
  const uniq = L => L.filter(c => { const k = c.en + '|' + c.img; if (seen[k]) return false; seen[k] = 1; return true; });
  let L = uniq(all.filter(c => pbqLearned(c.u)));
  for (let i = 0; L.length < 6 && i < PBQ_UNITS.length; i++) { const u = PBQ_UNITS[i]; if (!pbqLearned(u)) L = L.concat(uniq(all.filter(c => c.u === u))); }
  return L;
}
function qcCards() { return PBQ_CARDS || []; }
function qcPool() { return pbqPool(); }
function qcStagePool() { return pbqPool(); }


/* ===== CỔNG VÀO CHO VỎ WEB NHÀ ===== */
function pbqNav(h) { curHash = h; route(); }
function pbqClick(e) {
  const a = e.target.closest('[data-href], a[href^="#/"]'); if (!a || !app || !app.contains(a)) return;
  const h = a.dataset.href || a.getAttribute('href'); if (!h || h.charAt(0) !== '#') return;
  e.preventDefault();
  if (h === '#/hoc') { if (window.PB && PB.goHome) PB.goHome(); return; }
  pbqNav(h);
}
/* liên kết nằm trong hộp thoại (gắn vào body, ngoài khung Phòng đổi quà): vẫn đi theo đường dẫn nội bộ, không đổi địa chỉ trang */
document.addEventListener('click', function (e) {
  const a = e.target.closest && e.target.closest('.overlay a[href^="#/"]'); if (!a || !app) return;
  e.preventDefault();
  const h = a.getAttribute('href');
  if (h === '#/hoc') { if (window.PB && PB.goHome) PB.goHome(); return; }
  pbqNav(h);
}, true);
window.PBQ = {
  mount(host) {
    app = host; host.classList.add('pbq'); curHash = '#/qua';
    if (!host._pbq) { host._pbq = 1; host.addEventListener('click', pbqClick); }
    changMoLuc(); route();
  },
  leave() {
    try { if (qvoice) { qvoice.onended = null; qvoice.pause(); } } catch (e) {}
    try { if (typeof qcMicClose === 'function') qcMicClose(); } catch (e) {}
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    app = null;
  },
  state: () => ({ P, wallet: qWallet(), earned: qEarned(), lessons: qLessons() }),
  nav: pbqNav
};

})();
