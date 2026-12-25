const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}}),er=[];p.on('pageerror',e=>er.push(e.message));const O='/tmp/claude-0/s/250010202848/scratchpad/pb/';
await p.goto('http://localhost:8123/nha/index.html');await p.waitForTimeout(900);
await p.evaluate(()=>{PB.speakTTS=()=>Promise.resolve();window.Audio=function(){const a={play(){setTimeout(()=>a.onended&&a.onended(),2);return Promise.resolve()},pause(){}};return a};PB.wait=()=>new Promise(r=>setTimeout(r,1));PB.micTurn=async()=>{}});
await p.evaluate(()=>PB.hubWeek('U4'));await p.waitForTimeout(700);
const buoc=()=>p.evaluate(async()=>{let truoc='';for(let i=0;i<900;i++){await new Promise(r=>setTimeout(r,8));const h=document.getElementById('pb-host');if(!h)return 'thoát';const s=h.dataset.step;if(s==='thieu')return h.innerText;if(h.querySelector('.pb-endt')&&/^Ngày/.test(h.querySelector('.pb-endt').textContent))return 'XONG NGÀY';
 const e=h.querySelector('.pb-end .pb-btn');const x=[...h.querySelectorAll('button')].filter(z=>/^▶?\s*(Tiếp|Xong|Bỏ qua)/.test(z.innerText.trim())||/✔/.test(z.innerText));if(e||x.length){const c=(e||x[0]);c.click();await new Promise(r=>setTimeout(r,20));const h2=document.getElementById('pb-host');if(!h2)return 'thoát';if(h2.dataset.step==='thieu')return h2.innerText;if(h2.dataset.step!==s&&window.MOT)return 'sang '+h2.dataset.step;continue}
 const a=[...h.querySelectorAll('.pbg-area button')];for(const z of a){z.click();if(z.classList.contains('right'))break}}return 'hết giờ ở '+document.getElementById('pb-host').dataset.step});
await p.evaluate(()=>PB.hubDay(17,8));await p.waitForTimeout(300);console.log('Học mỗi bước 8 →',JSON.stringify(await buoc()));await p.screenshot({path:O+'thieu.png'});
console.log('đã lưu:',await p.evaluate(()=>[localStorage.pb_done_U4,localStorage.pb_buoc_U4].join(' | ')));
await p.evaluate(()=>{[...document.querySelectorAll('#pb-host button')].find(z=>/Để sau/.test(z.innerText)).click()});await p.waitForTimeout(400);await p.screenshot({path:O+'ngay17.png'});
console.log('màn ngày:',await p.evaluate(()=>[document.querySelector('.ls-gonext').innerText,document.querySelectorAll('.dy-tiles .done').length+' ô xong',document.querySelector('.ls-prog i').style.width].join(' · ')));
await p.evaluate(()=>{localStorage.pb_buoc_U4=JSON.stringify({17:{1:1,2:1,3:1,4:1,5:1,6:1,8:1}})});await p.reload();await p.waitForTimeout(900);
await p.evaluate(()=>{PB.speakTTS=()=>Promise.resolve();window.Audio=function(){const a={play(){setTimeout(()=>a.onended&&a.onended(),2);return Promise.resolve()},pause(){}};return a};PB.wait=()=>new Promise(r=>setTimeout(r,1));PB.micTurn=async()=>{}});
await p.evaluate(()=>PB.hubWeek('U4'));await p.waitForTimeout(600);await p.evaluate(()=>PB.hubDay(17,7));await p.waitForTimeout(200);console.log('Học nốt bước 7 →',await buoc(),'| lưu:',await p.evaluate(()=>localStorage.pb_done_U4));
console.log('lỗi',er);await b.close()})()
